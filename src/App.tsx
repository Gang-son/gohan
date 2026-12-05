import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal } from "lucide-react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import type {
  CloudConfig,
  CloudConnectionStatus,
  GuestProgress,
  MediaSlotKey,
  MediaSource,
  MediaViewItem,
  PhotoViewItem,
  StageNumber,
} from "./types/journey";
import {
  addPhotos,
  clearAllPhotos,
  deleteMediaSlot,
  deletePhoto,
  getAllPhotos,
  getMediaSlot,
  getTextContent,
  loadGuestProgress,
  replacePhoto,
  resetGuestProgress,
  saveGuestProgress,
  saveMediaSlot,
  saveTextContent,
  updatePhotoCaption,
} from "./utils/storage";
import {
  checkCloudConnection,
  cloudClearAllPhotos,
  cloudDeleteMediaSlot,
  cloudDeletePhoto,
  cloudReplacePhoto,
  cloudSaveMediaSlot,
  cloudSaveTextContent,
  cloudUpdatePhotoCaption,
  cloudUploadPhotos,
  fetchAllCloudMedia,
  getActiveCloudConfig,
  isCloudConfigured,
} from "./utils/cloudStorage";
import { musicEngine } from "./utils/audioEngine";
import { MagicalBackdrop } from "./components/MagicalBackdrop";
import { MusicController } from "./components/MusicController";
import { OwnerDashboard, type OwnerTab } from "./components/OwnerDashboard";
import { Stage1Welcome } from "./components/stages/Stage1Welcome";
import { Stage2Wishes } from "./components/stages/Stage2Wishes";
import { Stage3Quiz } from "./components/stages/Stage3Quiz";
import { Stage4Gallery } from "./components/stages/Stage4Gallery";
import { Stage5Game } from "./components/stages/Stage5Game";
import { Stage6Letter } from "./components/stages/Stage6Letter";
import { Stage7Secret } from "./components/stages/Stage7Secret";
import { Stage8Finale } from "./components/stages/Stage8Finale";

const INITIAL_CLOUD_STATUS: CloudConnectionStatus = {
  configured: false,
  reachable: false,
  schemaReady: false,
  bucketReady: false,
  ownerEmail: null,
  canWrite: false,
  writeMode: "unknown",
  message: "Checking storage configuration...",
};

export function App() {
  // Guest sequential progress (persisted in browser localStorage)
  const [progress, setProgress] = useState<GuestProgress>(() => loadGuestProgress());
  const [activeStage, setActiveStage] = useState<StageNumber>(
    () => loadGuestProgress().currentStage
  );

  // Unified media state (persistent Cloud Storage + non-destructive local IndexedDB merge)
  const [photos, setPhotos] = useState<PhotoViewItem[]>([]);
  const [voiceMedia, setVoiceMedia] = useState<MediaViewItem | null>(null);
  const [videoMedia, setVideoMedia] = useState<MediaViewItem | null>(null);
  const [bgMusicMedia, setBgMusicMedia] = useState<MediaViewItem | null>(null);
  const [letterText, setLetterText] = useState<string>("");
  const [secretMessage, setSecretMessage] = useState<string>("");
  const [textSource, setTextSource] = useState<MediaSource>("local");
  const [isLoadingMedia, setIsLoadingMedia] = useState<boolean>(true);

  // Persistent cloud status & summary stats
  const [cloudConfig, setCloudConfig] = useState<CloudConfig>(() =>
    getActiveCloudConfig()
  );
  const [cloudStatus, setCloudStatus] =
    useState<CloudConnectionStatus>(INITIAL_CLOUD_STATUS);
  const [cloudStats, setCloudStats] = useState({
    photoCount: 0,
    hasVoice: false,
    hasVideo: false,
    hasLetter: false,
    hasSecret: false,
    totalBytes: 0,
  });

  // Track active local blob URLs for proper cleanup (zero memory leaks)
  const localPhotoUrlsRef = useRef<string[]>([]);
  const localMediaUrlsRef = useRef<Partial<Record<MediaSlotKey, string>>>({});
  const loadSeqRef = useRef<number>(0);

  // Background music controls
  const [musicOn, setMusicOn] = useState<boolean>(false);
  const [musicVolume, setMusicVolume] = useState<number>(0.42);
  const [musicDucked, setMusicDucked] = useState<boolean>(false);

  // Replay triggers (used by Owner Dashboard)
  const [gameReplaySignal, setGameReplaySignal] = useState<number>(0);
  const [finaleReplaySignal, setFinaleReplaySignal] = useState<number>(0);

  // Owner Dashboard modal state
  const [ownerOpen, setOwnerOpen] = useState<boolean>(false);
  const [ownerTab, setOwnerTab] = useState<OwnerTab>("cloud");
  const [isOwnerPreview, setIsOwnerPreview] = useState<boolean>(false);

  const cloudWriteReady =
    cloudStatus.schemaReady && cloudStatus.bucketReady && cloudStatus.canWrite;

  /**
   * Loads media from BOTH persistent Cloud Storage (Supabase) and this device's
   * existing local IndexedDB (`magical-birthday-journey-spect-suu-v1`).
   * - Every guest phone automatically receives all cloud photos, letter, voice & video.
   * - The owner's original phone preserves all unmigrated local uploads with ZERO deletion
   *   and ZERO duplicates (deduplicated by client_id and name+size fingerprint).
   */
  const refreshAllMedia = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    setIsLoadingMedia(true);

    const cfg = getActiveCloudConfig();
    setCloudConfig(cfg);

    // 1. Always read local IndexedDB (non-destructive)
    const [localPhotoRecs, localVoiceRec, localVideoRec, localBgRec, localTxt] =
      await Promise.all([
        getAllPhotos(),
        getMediaSlot("voice"),
        getMediaSlot("video"),
        getMediaSlot("bgMusic"),
        getTextContent(),
      ]);

    // 2. If cloud is configured, check status & fetch persistent cloud records
    let status: CloudConnectionStatus;
    let cloudData: Awaited<ReturnType<typeof fetchAllCloudMedia>> | null = null;

    if (isCloudConfigured(cfg)) {
      status = await checkCloudConnection();
      if (status.schemaReady) {
        try {
          cloudData = await fetchAllCloudMedia();
        } catch {
          cloudData = null;
        }
      }
    } else {
      status = {
        configured: false,
        reachable: false,
        schemaReady: false,
        bucketReady: false,
        ownerEmail: null,
        canWrite: false,
        writeMode: "unknown",
        message:
          "No persistent cloud backend connected yet. Uploads are currently saved only in this device's local browser storage.",
      };
    }

    if (seq !== loadSeqRef.current) return;

    setCloudStatus(status);
    setCloudStats({
      photoCount: cloudData?.photos.length ?? 0,
      hasVoice: Boolean(cloudData?.voice),
      hasVideo: Boolean(cloudData?.video),
      hasLetter: Boolean(cloudData?.text.letter.length),
      hasSecret: Boolean(cloudData?.text.secretMessage.length),
      totalBytes: cloudData?.totalBytes ?? 0,
    });

    // 3. Merge photos safely (cloud first + any unmigrated local photos, zero duplicates)
    const cloudPhotos = cloudData?.photos ?? [];
    const cloudClientIds = new Set(
      cloudPhotos.map((p) => p.clientId).filter(Boolean)
    );
    const cloudFingerprints = new Set(
      cloudPhotos.map((p) => `${p.name}::${p.size}`)
    );

    const oldPhotoUrls = localPhotoUrlsRef.current;
    const nextLocalPhotoUrls: string[] = [];
    const unmigratedLocalPhotos: PhotoViewItem[] = [];

    for (const rec of localPhotoRecs) {
      const size = rec.blob?.size ?? rec.size ?? 0;
      const fp = `${rec.name}::${size}`;
      const alreadyInCloud = cloudClientIds.has(rec.id) || cloudFingerprints.has(fp);
      if (alreadyInCloud) continue;

      const url = URL.createObjectURL(rec.blob);
      nextLocalPhotoUrls.push(url);
      unmigratedLocalPhotos.push({
        id: rec.id,
        clientId: rec.id,
        name: rec.name,
        mimeType: rec.mimeType || rec.blob?.type || "image/jpeg",
        size,
        url,
        caption: rec.caption,
        createdAt: rec.createdAt,
        order: rec.order,
        source: "local",
        hasLocalCopy: true,
      });
    }

    localPhotoUrlsRef.current = nextLocalPhotoUrls;
    setPhotos([...cloudPhotos, ...unmigratedLocalPhotos]);

    // 4. Merge media slots (prefer cloud when present, fall back to local copy untouched)
    const oldMediaUrls = { ...localMediaUrlsRef.current };
    const nextMediaUrls: Partial<Record<MediaSlotKey, string>> = {};

    const resolveSlot = (
      key: MediaSlotKey,
      cloudItem: MediaViewItem | null,
      localRec: typeof localVoiceRec
    ): MediaViewItem | null => {
      if (cloudItem) {
        return {
          ...cloudItem,
          hasLocalCopy: Boolean(localRec),
        };
      }
      if (localRec && localRec.blob) {
        const url = URL.createObjectURL(localRec.blob);
        nextMediaUrls[key] = url;
        return {
          key: localRec.key,
          name: localRec.name,
          mimeType: localRec.mimeType || localRec.blob.type || "",
          size: localRec.blob.size ?? localRec.size,
          url,
          updatedAt: localRec.updatedAt,
          source: "local",
          hasLocalCopy: true,
        };
      }
      return null;
    };

    const nextVoice = resolveSlot("voice", cloudData?.voice ?? null, localVoiceRec);
    const nextVideo = resolveSlot("video", cloudData?.video ?? null, localVideoRec);
    const nextBg = resolveSlot("bgMusic", cloudData?.bgMusic ?? null, localBgRec);

    localMediaUrlsRef.current = nextMediaUrls;
    setVoiceMedia(nextVoice);
    setVideoMedia(nextVideo);
    setBgMusicMedia(nextBg);
    musicEngine.setCustomTrack(nextBg ? nextBg.url : null);

    // 5. Merge exact birthday letter & secret message (verbatim — never altered)
    const cLetter = cloudData?.text.letter ?? "";
    const cSecret = cloudData?.text.secretMessage ?? "";
    const finalLetter = cLetter.length > 0 ? cLetter : localTxt.letter;
    const finalSecret = cSecret.length > 0 ? cSecret : localTxt.secretMessage;
    setLetterText(finalLetter);
    setSecretMessage(finalSecret);
    setTextSource(
      cLetter.length > 0 || cSecret.length > 0 ? "cloud" : "local"
    );

    setIsLoadingMedia(false);

    // Revoke superseded local blob URLs after React paints new references
    window.setTimeout(() => {
      oldPhotoUrls.forEach((u) => URL.revokeObjectURL(u));
      Object.values(oldMediaUrls).forEach((u) => {
        if (u) URL.revokeObjectURL(u);
      });
    }, 450);
  }, []);

  // Initial load on startup & hash listener for Owner Dashboard (#owner)
  useEffect(() => {
    refreshAllMedia();

    if (window.location.hash.toLowerCase() === "#owner") {
      setOwnerOpen(true);
    }
    const onHash = () => {
      if (window.location.hash.toLowerCase() === "#owner") {
        setOwnerOpen(true);
      }
    };
    window.addEventListener("hashchange", onHash);

    return () => {
      window.removeEventListener("hashchange", onHash);
      localPhotoUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      Object.values(localMediaUrlsRef.current).forEach((u) => {
        if (u) URL.revokeObjectURL(u);
      });
      musicEngine.stop();
    };
  }, [refreshAllMedia]);

  // Keep page scrolled smoothly to top on stage transitions
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeStage]);

  // Strict sequential stage advancement (1 → 8)
  const advanceToStage = useCallback((nextStage: StageNumber) => {
    setActiveStage(nextStage);
    setIsOwnerPreview(false);
    setProgress((prev) => {
      const completed = Math.max(prev.highestCompletedStage, nextStage - 1);
      const updated: GuestProgress = {
        currentStage: nextStage,
        highestCompletedStage: completed,
        completedAll: prev.completedAll,
        updatedAt: Date.now(),
      };
      saveGuestProgress(updated);
      return updated;
    });
  }, []);

  const handleJourneyCompleted = useCallback(() => {
    const updated: GuestProgress = {
      currentStage: 8,
      highestCompletedStage: 8,
      completedAll: true,
      updatedAt: Date.now(),
    };
    saveGuestProgress(updated);
    setProgress(updated);
  }, []);

  // Music toggle & first interaction start
  const handleToggleMusic = useCallback(() => {
    setMusicOn((prev) => {
      const next = !prev;
      if (next) {
        musicEngine.setVolume(musicVolume);
        musicEngine.start();
      } else {
        musicEngine.stop();
      }
      return next;
    });
  }, [musicVolume]);

  const handleVolumeChange = useCallback((v: number) => {
    setMusicVolume(v);
    musicEngine.setVolume(v);
  }, []);

  const handleMediaPriorityChange = useCallback((active: boolean) => {
    setMusicDucked(active);
    musicEngine.setDucked(active);
  }, []);

  const handleBeginJourney = useCallback(() => {
    musicEngine.setVolume(musicVolume);
    musicEngine.start();
    setMusicOn(true);
    musicEngine.playChime("sparkle");
    advanceToStage(2);
  }, [advanceToStage, musicVolume]);

  // Owner Dashboard handlers (routes to persistent Cloud Storage when signed in)
  const openOwnerDashboard = useCallback(
    (tab?: OwnerTab) => {
      setOwnerTab(
        tab ??
          (cloudStatus.schemaReady && cloudStatus.bucketReady && cloudStatus.canWrite
            ? "photos"
            : "cloud")
      );
      setOwnerOpen(true);
    },
    [cloudStatus.bucketReady, cloudStatus.canWrite, cloudStatus.schemaReady]
  );

  const handleCloseOwner = useCallback(() => {
    setOwnerOpen(false);
    if (window.location.hash.toLowerCase() === "#owner") {
      try {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );
      } catch {
        // ignore history error
      }
    }
  }, []);

  const assertCloudEditable = () => {
    if (cloudStatus.schemaReady && cloudStatus.bucketReady && !cloudStatus.canWrite) {
      throw new Error(
        "Cloud storage is connected in Read-Only mode. Open the Cloud Sync tab and sign in with your Owner email & password to save changes across all devices."
      );
    }
  };

  const handleAddPhotos = async (files: File[]) => {
    assertCloudEditable();
    if (cloudWriteReady) {
      await cloudUploadPhotos(files);
    } else {
      await addPhotos(files);
    }
    await refreshAllMedia();
  };

  const handleReplacePhoto = async (photo: PhotoViewItem, file: File) => {
    if (photo.source === "cloud") {
      assertCloudEditable();
      await cloudReplacePhoto(photo.id, photo.storagePath, file);
    } else if (cloudWriteReady) {
      // Promote replacement directly to cloud? Keep original local safe & update local copy
      await replacePhoto(photo.id, file);
    } else {
      await replacePhoto(photo.id, file);
    }
    await refreshAllMedia();
  };

  const handleUpdatePhotoCaption = async (photo: PhotoViewItem, caption: string) => {
    if (photo.source === "cloud") {
      assertCloudEditable();
      await cloudUpdatePhotoCaption(photo.id, caption);
    } else {
      await updatePhotoCaption(photo.id, caption);
    }
    setPhotos((prev) =>
      prev.map((p) => (p.id === photo.id && p.source === photo.source ? { ...p, caption } : p))
    );
  };

  const handleDeletePhoto = async (photo: PhotoViewItem) => {
    if (photo.source === "cloud") {
      assertCloudEditable();
      await cloudDeletePhoto(photo.id, photo.storagePath);
    } else {
      await deletePhoto(photo.id);
    }
    await refreshAllMedia();
  };

  const handleClearAllPhotos = async () => {
    assertCloudEditable();
    if (cloudWriteReady && cloudStats.photoCount > 0) {
      await cloudClearAllPhotos();
    } else {
      await clearAllPhotos();
    }
    await refreshAllMedia();
  };

  const handleSaveText = async (data: { letter: string; secretMessage: string }) => {
    assertCloudEditable();
    if (cloudWriteReady) {
      await cloudSaveTextContent(data);
      // Mirror local backup safely as well
      await saveTextContent(data).catch(() => {});
    } else {
      await saveTextContent(data);
    }
    await refreshAllMedia();
  };

  const handleSaveMedia = async (key: MediaSlotKey, file: File) => {
    assertCloudEditable();
    if (cloudWriteReady) {
      const current =
        key === "voice" ? voiceMedia : key === "video" ? videoMedia : bgMusicMedia;
      await cloudSaveMediaSlot(
        key,
        file,
        file.name,
        file.type,
        current?.source === "cloud" ? current.storagePath : undefined
      );
    } else {
      await saveMediaSlot(key, file);
    }
    await refreshAllMedia();
  };

  const handleDeleteMedia = async (key: MediaSlotKey) => {
    const current =
      key === "voice" ? voiceMedia : key === "video" ? videoMedia : bgMusicMedia;
    if (!current) return;
    if (current.source === "cloud") {
      assertCloudEditable();
      await cloudDeleteMediaSlot(key, current.storagePath);
    } else {
      await deleteMediaSlot(key);
    }
    await refreshAllMedia();
  };

  const handlePreviewStage = (stage: StageNumber) => {
    setActiveStage(stage);
    setIsOwnerPreview(true);
  };

  const handleReplayGame = () => {
    setActiveStage(5);
    setGameReplaySignal((n) => n + 1);
    setIsOwnerPreview(true);
  };

  const handleReplayFinale = () => {
    setActiveStage(8);
    setFinaleReplaySignal((n) => n + 1);
    setIsOwnerPreview(true);
  };

  const handleResetProgress = () => {
    const fresh = resetGuestProgress();
    setProgress(fresh);
    setActiveStage(1);
    setIsOwnerPreview(false);
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden">
      {/* Continuous evolving magical pastel sky backdrop */}
      <MagicalBackdrop stage={activeStage} />

      {/* Subtle unobtrusive Owner Dashboard trigger (NO stage lists or timeline on guest screen!) */}
      <div className="fixed top-3 left-3 sm:top-5 sm:left-5 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => openOwnerDashboard()}
          aria-label="Open Owner Dashboard"
          title="Owner Dashboard"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/25 text-white/55 hover:text-white border border-white/15 backdrop-blur-md transition-all duration-300"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>

        {isOwnerPreview && (
          <button
            type="button"
            onClick={() => {
              setIsOwnerPreview(false);
              setActiveStage(progress.currentStage);
            }}
            className="rounded-full bg-amber-300/25 hover:bg-amber-300/40 px-3 py-1.5 text-[11px] font-bold text-amber-100 border border-amber-200/40 backdrop-blur-md transition-colors"
          >
            Preview Mode • Resume Guest
          </button>
        )}
      </div>

      {/* Floating Background Music ON/OFF & Volume Control */}
      <MusicController
        isPlaying={musicOn}
        isDucked={musicDucked}
        volume={musicVolume}
        hasCustomTrack={Boolean(bgMusicMedia)}
        onToggle={handleToggleMusic}
        onVolumeChange={handleVolumeChange}
      />

      {/* STRICT SINGLE-STAGE SEQUENTIAL VIEWPORT (EXACTLY 8 STAGES, ONE AT A TIME) */}
      <main className="relative z-10 min-h-[100dvh] w-full">
        <AnimatePresence mode="wait">
          {activeStage === 1 && (
            <motion.div
              key="stage-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.03 }}
              transition={{ duration: 0.65, ease: "easeInOut" }}
            >
              <Stage1Welcome onBegin={handleBeginJourney} />
            </motion.div>
          )}

          {activeStage === 2 && (
            <motion.div
              key="stage-2"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
            >
              <Stage2Wishes onContinue={() => advanceToStage(3)} />
            </motion.div>
          )}

          {activeStage === 3 && (
            <motion.div
              key="stage-3"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.55, ease: "easeInOut" }}
            >
              <Stage3Quiz onUnlockNext={() => advanceToStage(4)} />
            </motion.div>
          )}

          {activeStage === 4 && (
            <motion.div
              key="stage-4"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.55, ease: "easeInOut" }}
            >
              <Stage4Gallery
                photos={photos}
                isLoadingMedia={isLoadingMedia}
                onContinue={() => advanceToStage(5)}
              />
            </motion.div>
          )}

          {activeStage === 5 && (
            <motion.div
              key="stage-5"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            >
              <Stage5Game
                replaySignal={gameReplaySignal}
                onContinue={() => advanceToStage(6)}
              />
            </motion.div>
          )}

          {activeStage === 6 && (
            <motion.div
              key="stage-6"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.55, ease: "easeInOut" }}
            >
              <Stage6Letter
                letterText={letterText}
                isLoadingMedia={isLoadingMedia}
                onContinue={() => advanceToStage(7)}
              />
            </motion.div>
          )}

          {activeStage === 7 && (
            <motion.div
              key="stage-7"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
            >
              <Stage7Secret
                voiceMedia={voiceMedia}
                videoMedia={videoMedia}
                secretMessage={secretMessage}
                isLoadingMedia={isLoadingMedia}
                onMediaPriorityChange={handleMediaPriorityChange}
                onContinueToFinale={() => advanceToStage(8)}
              />
            </motion.div>
          )}

          {activeStage === 8 && (
            <motion.div
              key="stage-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.85, ease: "easeInOut" }}
            >
              <Stage8Finale
                replaySignal={finaleReplaySignal}
                initiallyCompleted={progress.completedAll}
                onJourneyCompleted={handleJourneyCompleted}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Owner Dashboard Modal (only opens on deliberate owner action) */}
      <AnimatePresence>
        {ownerOpen && (
          <OwnerDashboard
            initialTab={ownerTab}
            photos={photos}
            letterText={letterText}
            secretMessage={secretMessage}
            textSource={textSource}
            voiceMedia={voiceMedia}
            videoMedia={videoMedia}
            bgMusicMedia={bgMusicMedia}
            cloudConfig={cloudConfig}
            cloudStatus={cloudStatus}
            cloudPhotoCount={cloudStats.photoCount}
            cloudHasVoice={cloudStats.hasVoice}
            cloudHasVideo={cloudStats.hasVideo}
            cloudHasLetter={cloudStats.hasLetter}
            cloudHasSecret={cloudStats.hasSecret}
            cloudTotalBytes={cloudStats.totalBytes}
            currentStage={activeStage}
            onClose={handleCloseOwner}
            onRefreshAll={refreshAllMedia}
            onAddPhotos={handleAddPhotos}
            onReplacePhoto={handleReplacePhoto}
            onUpdatePhotoCaption={handleUpdatePhotoCaption}
            onDeletePhoto={handleDeletePhoto}
            onClearAllPhotos={handleClearAllPhotos}
            onSaveText={handleSaveText}
            onSaveMedia={handleSaveMedia}
            onDeleteMedia={handleDeleteMedia}
            onPreviewStage={handlePreviewStage}
            onReplayGame={handleReplayGame}
            onReplayFinale={handleReplayFinale}
            onResetGuestProgress={handleResetProgress}
          />
        )}
      </AnimatePresence>
      
      {/* Vercel Speed Insights */}
      <SpeedInsights />
    </div>
  );
}

export default App;
