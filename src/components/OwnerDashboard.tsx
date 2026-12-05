import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Eye,
  FileText,
  Film,
  Gamepad2,
  HardDrive,
  ImagePlus,
  Mic,
  Music,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  CloudConfig,
  CloudConnectionStatus,
  MediaSlotKey,
  MediaSource,
  MediaViewItem,
  PhotoViewItem,
  StageNumber,
  StorageEstimateInfo,
} from "../types/journey";
import { CLOUD_FREE_LIMITS } from "../config/cloudConfig";
import { formatBytes, getStorageEstimate } from "../utils/storage";
import { CloudSyncPanel } from "./CloudSyncPanel";

export type OwnerTab = "cloud" | "photos" | "text" | "media" | "preview";

interface OwnerDashboardProps {
  initialTab?: OwnerTab;
  photos: PhotoViewItem[];
  letterText: string;
  secretMessage: string;
  textSource: MediaSource;
  voiceMedia: MediaViewItem | null;
  videoMedia: MediaViewItem | null;
  bgMusicMedia: MediaViewItem | null;
  cloudConfig: CloudConfig;
  cloudStatus: CloudConnectionStatus;
  cloudPhotoCount: number;
  cloudHasVoice: boolean;
  cloudHasVideo: boolean;
  cloudHasLetter: boolean;
  cloudHasSecret: boolean;
  cloudTotalBytes: number;
  currentStage: StageNumber;
  onClose: () => void;
  onRefreshAll: () => Promise<void>;
  onAddPhotos: (files: File[]) => Promise<void>;
  onReplacePhoto: (photo: PhotoViewItem, file: File) => Promise<void>;
  onUpdatePhotoCaption: (photo: PhotoViewItem, caption: string) => Promise<void>;
  onDeletePhoto: (photo: PhotoViewItem) => Promise<void>;
  onClearAllPhotos: () => Promise<void>;
  onSaveText: (data: { letter: string; secretMessage: string }) => Promise<void>;
  onSaveMedia: (key: MediaSlotKey, file: File) => Promise<void>;
  onDeleteMedia: (key: MediaSlotKey) => Promise<void>;
  onPreviewStage: (stage: StageNumber) => void;
  onReplayGame: () => void;
  onReplayFinale: () => void;
  onResetGuestProgress: () => void;
}

const STAGE_LABELS: Array<{ num: StageNumber; title: string; subtitle: string }> = [
  { num: 1, title: "Magical Welcome", subtitle: "Cinematic opening & begin button" },
  { num: 2, title: "First Birthday Wishes", subtitle: "Happy Birthday Spect Suu ❤️" },
  { num: 3, title: "Interactive Quiz", subtitle: "2 exact questions" },
  { num: 4, title: "Photo Gallery", subtitle: "Polaroid memory collage" },
  { num: 5, title: "Flying Hearts Game", subtitle: "Playable mini-game" },
  { num: 6, title: "Birthday Letter", subtitle: "Animated wax-sealed envelope" },
  { num: 7, title: "Secret Surprise", subtitle: "Voice, video & hidden heart" },
  { num: 8, title: "December 7 Finale", subtitle: "Cake (Jashi) & Jhaswini reveal" },
];

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  initialTab = "cloud",
  photos,
  letterText,
  secretMessage,
  textSource,
  voiceMedia,
  videoMedia,
  bgMusicMedia,
  cloudConfig,
  cloudStatus,
  cloudPhotoCount,
  cloudHasVoice,
  cloudHasVideo,
  cloudHasLetter,
  cloudHasSecret,
  cloudTotalBytes,
  currentStage,
  onClose,
  onRefreshAll,
  onAddPhotos,
  onReplacePhoto,
  onUpdatePhotoCaption,
  onDeletePhoto,
  onClearAllPhotos,
  onSaveText,
  onSaveMedia,
  onDeleteMedia,
  onPreviewStage,
  onReplayGame,
  onReplayFinale,
  onResetGuestProgress,
}) => {
  const [tab, setTab] = useState<OwnerTab>(initialTab);
  const [draftLetter, setDraftLetter] = useState(letterText);
  const [draftSecret, setDraftSecret] = useState(secretMessage);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "error"; text: string } | null>(
    null
  );
  const [storageInfo, setStorageInfo] = useState<StorageEstimateInfo>({
    usage: 0,
    quota: 0,
    supported: false,
  });

  const replacePhotoRef = useRef<PhotoViewItem | null>(null);
  const cloudWriteReady =
    cloudStatus.schemaReady && cloudStatus.bucketReady && cloudStatus.canWrite;
  const localOnlyPhotoCount = photos.filter((p) => p.source === "local").length;
  const replacePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const addPhotosInputRef = useRef<HTMLInputElement | null>(null);
  const letterFileInputRef = useRef<HTMLInputElement | null>(null);
  const voiceInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const bgMusicInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setDraftLetter(letterText);
  }, [letterText]);

  useEffect(() => {
    setDraftSecret(secretMessage);
  }, [secretMessage]);

  const refreshEstimate = async () => {
    const est = await getStorageEstimate();
    setStorageInfo(est);
  };

  useEffect(() => {
    refreshEstimate();
  }, [photos.length, voiceMedia?.updatedAt, videoMedia?.updatedAt, bgMusicMedia?.updatedAt]);

  const showToast = (type: "ok" | "error", text: string) => {
    setNotice({ type, text });
  };

  const handlePhotoFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (!valid.length) {
      showToast("error", "Please select valid image files (JPG, PNG, WebP, etc.).");
      return;
    }
    setBusy(true);
    try {
      await onAddPhotos(valid);
      showToast(
        "ok",
        `Added ${valid.length} original-quality ${
          valid.length === 1 ? "photograph" : "photographs"
        }!`
      );
      await refreshEstimate();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to save photos.");
    } finally {
      setBusy(false);
      if (addPhotosInputRef.current) addPhotosInputRef.current.value = "";
    }
  };

  const handleReplacePhotoFile = async (fileList: FileList | null) => {
    const target = replacePhotoRef.current;
    const file = fileList?.[0];
    if (!target || !file) return;
    if (!file.type.startsWith("image/")) {
      showToast("error", "Please choose a valid image file to replace this photo.");
      return;
    }
    setBusy(true);
    try {
      await onReplacePhoto(target, file);
      showToast(
        "ok",
        target.source === "cloud" || cloudWriteReady
          ? "Photograph replaced in permanent cloud storage (original quality preserved)."
          : "Photograph replaced in local browser storage (original quality preserved)."
      );
      await refreshEstimate();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to replace photograph."
      );
    } finally {
      setBusy(false);
      replacePhotoRef.current = null;
      if (replacePhotoInputRef.current) replacePhotoInputRef.current.value = "";
    }
  };

  const handleImportLetterTxt = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setDraftLetter(content);
      showToast(
        "ok",
        `Loaded "${file.name}" verbatim. Tap Save Messages to store it.`
      );
    } catch {
      showToast("error", "Could not read that text file. Try pasting your letter directly.");
    } finally {
      if (letterFileInputRef.current) letterFileInputRef.current.value = "";
    }
  };

  const handleSaveTexts = async () => {
    setBusy(true);
    try {
      await onSaveText({ letter: draftLetter, secretMessage: draftSecret });
      showToast(
        "ok",
        "Saved your exact birthday letter and secret message without any edits."
      );
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to save text.");
    } finally {
      setBusy(false);
    }
  };

  const handleUploadMedia = async (key: MediaSlotKey, fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;

    if (key === "video") {
      const isSupportedVideo =
        file.type === "video/mp4" ||
        file.type === "video/webm" ||
        /\.(mp4|webm|m4v)$/i.test(file.name);
      if (!isSupportedVideo) {
        showToast(
          "error",
          "Please upload an MP4 or WebM personal video for reliable Android and desktop playback."
        );
        return;
      }
      const limit = cloudWriteReady ? CLOUD_FREE_LIMITS.maxFileBytes : 150 * 1024 * 1024;
      if (file.size > limit) {
        showToast(
          "error",
          cloudWriteReady
            ? `This video is ${formatBytes(
                file.size
              )}, which exceeds Supabase Free Plan's 50 MB single-file upload limit. Compress it under 50 MB (e.g. 720p MP4) so every phone loads it quickly.`
            : `This video is ${formatBytes(
                file.size
              )}. Free-plan browser storage works best with MP4/WebM files under ~150 MB (and Supabase Free Plan allows up to 50 MB per file for cross-device sync).`
        );
        return;
      }
    } else if (!file.type.startsWith("audio/") && !/\.(mp3|wav|m4a|ogg|aac|webm)$/i.test(file.name)) {
      showToast(
        "error",
        "Please upload a valid audio file (MP3, WAV, M4A, OGG, AAC, or WebM)."
      );
      return;
    }

    setBusy(true);
    try {
      await onSaveMedia(key, file);
      const label =
        key === "voice"
          ? "Original voice recording"
          : key === "video"
          ? "Personal video"
          : "Custom background music";
      showToast("ok", `${label} saved (${formatBytes(file.size)})!`);
      await refreshEstimate();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (key === "voice" && voiceInputRef.current) voiceInputRef.current.value = "";
      if (key === "video" && videoInputRef.current) videoInputRef.current.value = "";
      if (key === "bgMusic" && bgMusicInputRef.current) bgMusicInputRef.current.value = "";
    }
  };

  const usagePct =
    storageInfo.supported && storageInfo.quota > 0
      ? Math.min(100, (storageInfo.usage / storageInfo.quota) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#120624]/82 backdrop-blur-lg p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Owner Dashboard"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 14 }}
        className="relative flex flex-col w-full max-w-4xl max-h-[93dvh] rounded-3xl glass-dark-dream border border-pink-200/35 overflow-hidden text-left text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-white/15 bg-white/5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-200" />
              Owner Dashboard
            </h2>
            <p className="text-xs text-pink-100/75">
              Upload your personal photos, letter, voice recording, video &amp; preview any stage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/28 px-3.5 py-2 text-xs sm:text-sm font-bold text-white border border-white/25 transition-colors"
            aria-label="Close Owner Dashboard"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 border-b border-white/12 overflow-x-auto bg-black/15 shrink-0">
          {[
            {
              id: "cloud" as const,
              label: cloudStatus.schemaReady && cloudStatus.bucketReady
                ? "Cloud Sync ✓"
                : "Cloud Sync",
              icon: cloudStatus.schemaReady && cloudStatus.bucketReady ? Cloud : CloudOff,
              dot:
                cloudStatus.schemaReady && cloudStatus.bucketReady
                  ? "bg-emerald-300"
                  : "bg-amber-300",
            },
            { id: "photos" as const, label: `Photos (${photos.length})`, icon: ImagePlus },
            { id: "text" as const, label: "Letter & Secret", icon: FileText },
            { id: "media" as const, label: "Voice, Video & Music", icon: Film },
            { id: "preview" as const, label: "Preview & Replay", icon: Eye },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setNotice(null);
                }}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold transition-all border ${
                  active
                    ? "bg-gradient-to-r from-pink-500/80 to-purple-500/80 text-white border-white/50 shadow-md"
                    : "bg-white/8 hover:bg-white/16 text-pink-100/85 border-white/15"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {"dot" in item && item.dot && (
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable body */}
        <div className="dream-scroll flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
          {/* Status Toast */}
          {notice && (
            <div
              className={`flex items-start justify-between gap-3 rounded-2xl px-4 py-3 text-xs sm:text-sm border ${
                notice.type === "ok"
                  ? "bg-emerald-500/20 border-emerald-300/45 text-emerald-50"
                  : "bg-rose-500/25 border-rose-300/50 text-rose-50"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {notice.type === "ok" ? (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-300" />
                ) : (
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-200" />
                )}
                <p className="leading-relaxed">{notice.text}</p>
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-white/70 hover:text-white shrink-0"
                aria-label="Dismiss message"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Compact active storage mode pill on non-cloud tabs */}
          {tab !== "cloud" && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs border flex flex-wrap items-center justify-between gap-2 ${
                cloudWriteReady
                  ? "bg-emerald-500/15 border-emerald-300/40 text-emerald-50"
                  : cloudStatus.schemaReady && cloudStatus.bucketReady
                  ? "bg-amber-400/15 border-amber-300/40 text-amber-50"
                  : "bg-sky-400/12 border-sky-200/30 text-sky-50"
              }`}
            >
              <span className="flex items-center gap-2">
                {cloudWriteReady ? (
                  <Cloud className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <HardDrive className="w-4 h-4 text-amber-200 shrink-0" />
                )}
                {cloudWriteReady ? (
                  <>
                    <strong>Cloud Write Mode Active</strong> — New uploads &amp; edits save
                    permanently to Supabase for every phone &amp; browser.
                    {localOnlyPhotoCount > 0 &&
                      ` (${localOnlyPhotoCount} local photo(s) ready to migrate in Cloud Sync.)`}
                  </>
                ) : cloudStatus.schemaReady && cloudStatus.bucketReady ? (
                  <>
                    <strong>Cloud connected (Read-Only)</strong> — Sign in as Owner in{" "}
                    <em>Cloud Sync</em> to save changes across all devices.
                  </>
                ) : (
                  <>
                    <strong>Local Browser Storage Mode</strong> — Files added here appear on
                    this device only until synced in <em>Cloud Sync</em>.
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => setTab("cloud")}
                className="rounded-full bg-white/18 hover:bg-white/28 px-3 py-1 text-[11px] font-bold text-white border border-white/25"
              >
                {cloudWriteReady ? "View Cloud Sync" : "Set Up Cloud Sync →"}
              </button>
            </div>
          )}

          {/* Browser storage bar on local/photos/media tabs */}
          {tab !== "cloud" && storageInfo.supported && storageInfo.quota > 0 && (
            <div className="rounded-2xl bg-white/8 border border-white/15 px-4 py-2.5">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-pink-100">
                  <HardDrive className="w-3.5 h-3.5 text-pink-200" />
                  This Device Browser Storage
                </span>
                <span className="text-pink-100/85">
                  {formatBytes(storageInfo.usage)} / {formatBytes(storageInfo.quota)} (
                  {usagePct.toFixed(1)}%)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-pink-400 via-purple-400 to-sky-300 transition-all duration-500"
                  style={{ width: `${Math.max(1.5, usagePct)}%` }}
                />
              </div>
            </div>
          )}

          {/* ==================== TAB 0: CLOUD SYNC & SAFE MIGRATION ==================== */}
          {tab === "cloud" && (
            <CloudSyncPanel
              cloudConfig={cloudConfig}
              cloudStatus={cloudStatus}
              cloudPhotoCount={cloudPhotoCount}
              cloudHasVoice={cloudHasVoice}
              cloudHasVideo={cloudHasVideo}
              cloudHasLetter={cloudHasLetter}
              cloudHasSecret={cloudHasSecret}
              cloudTotalBytes={cloudTotalBytes}
              onRefreshAll={onRefreshAll}
              onNotice={showToast}
            />
          )}

          {/* ==================== TAB 1: PHOTOS ==================== */}
          {tab === "photos" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Personal Photographs ({photos.length})
                  </h3>
                  <p className="text-xs text-pink-100/75">
                    Every uploaded photo is displayed individually in original quality — no
                    6-photo limit, no duplicates, no fake stock photos.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={addPhotosInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handlePhotoFiles(e.target.files)}
                  />
                  <input
                    ref={replacePhotoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleReplacePhotoFile(e.target.files)}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => addPhotosInputRef.current?.click()}
                    className="btn-magic inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold text-white border border-white/50 disabled:opacity-60"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Photos</span>
                  </button>
                  {photos.length > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (!window.confirm(`Delete all ${photos.length} uploaded photos?`)) return;
                        setBusy(true);
                        try {
                          await onClearAllPhotos();
                          showToast("ok", "Uploaded photographs removed.");
                        } catch (err) {
                          showToast(
                            "error",
                            err instanceof Error ? err.message : "Could not clear photographs."
                          );
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/25 hover:bg-rose-500/40 px-3.5 py-2.5 text-xs font-bold text-rose-100 border border-rose-300/35"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear All</span>
                    </button>
                  )}
                </div>
              </div>

              {photos.length === 0 ? (
                <button
                  type="button"
                  onClick={() => addPhotosInputRef.current?.click()}
                  className="w-full rounded-3xl border-2 border-dashed border-pink-300/45 bg-white/5 hover:bg-white/10 p-10 text-center transition-colors"
                >
                  <ImagePlus className="mx-auto w-10 h-10 text-pink-200 mb-3" />
                  <p className="text-sm font-bold text-white">
                    Tap to select one or multiple personal photographs
                  </p>
                  <p className="mt-1 text-xs text-pink-100/70">
                    Supports JPG, PNG, WebP, HEIC (where browser supports) • Upload as many
                    as you like
                  </p>
                </button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {photos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className="rounded-2xl bg-white/10 border border-white/18 p-3 flex flex-col gap-2.5"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-black/30">
                        <img
                          src={photo.url}
                          alt={photo.caption || photo.name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          #{idx + 1} • {formatBytes(photo.size)}
                        </span>
                        <span
                          className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                            photo.source === "cloud"
                              ? "bg-emerald-500/80 text-white border-emerald-200/70"
                              : "bg-amber-500/80 text-purple-950 border-amber-100/80"
                          }`}
                        >
                          {photo.source === "cloud" ? "Cloud ✓" : "Local Only"}
                        </span>
                      </div>

                      <input
                        type="text"
                        defaultValue={photo.caption ?? ""}
                        placeholder={`Optional caption (e.g. Memory #${idx + 1})`}
                        onBlur={async (e) => {
                          if (e.target.value === (photo.caption ?? "")) return;
                          try {
                            await onUpdatePhotoCaption(photo, e.target.value);
                          } catch (err) {
                            showToast(
                              "error",
                              err instanceof Error ? err.message : "Failed to save caption."
                            );
                          }
                        }}
                        className="w-full rounded-xl bg-black/25 border border-white/20 px-3 py-1.5 text-xs text-white placeholder:text-pink-100/45 focus:outline-none focus:border-pink-300"
                      />

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            replacePhotoRef.current = photo;
                            replacePhotoInputRef.current?.click();
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-white/14 hover:bg-white/24 px-2.5 py-1.5 text-xs font-bold text-white border border-white/20"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Replace</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              await onDeletePhoto(photo);
                              showToast("ok", "Photograph deleted.");
                            } catch (err) {
                              showToast(
                                "error",
                                err instanceof Error
                                  ? err.message
                                  : "Could not delete photograph."
                              );
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 px-3 py-1.5 text-xs font-bold text-rose-100 border border-rose-300/30"
                          aria-label={`Delete photo ${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 2: LETTER & SECRET MESSAGE ==================== */}
          {tab === "text" && (
            <div className="space-y-5">
              {/* Personal Birthday Letter */}
              <div className="rounded-2xl bg-white/8 border border-white/15 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white flex flex-wrap items-center gap-2">
                      <span>Personal Birthday Letter (Stage 6)</span>
                      {(letterText.length > 0 || secretMessage.length > 0) && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-body font-bold border ${
                            textSource === "cloud"
                              ? "bg-emerald-500/25 text-emerald-100 border-emerald-300/45"
                              : "bg-amber-400/25 text-amber-100 border-amber-300/45"
                          }`}
                        >
                          {textSource === "cloud" ? "Cloud ✓" : "Local Only"}
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-pink-100/75">
                      Displayed <strong>EXACTLY</strong> as you write it — never rewritten,
                      shortened, or auto-corrected.
                    </p>
                  </div>
                  <div>
                    <input
                      ref={letterFileInputRef}
                      type="file"
                      accept=".txt,text/plain"
                      className="hidden"
                      onChange={(e) => handleImportLetterTxt(e.target.files)}
                    />
                    <button
                      type="button"
                      onClick={() => letterFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white border border-white/25"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import .txt file
                    </button>
                  </div>
                </div>
                <textarea
                  rows={8}
                  value={draftLetter}
                  onChange={(e) => setDraftLetter(e.target.value)}
                  placeholder="Write or paste your exact original birthday letter for Spect Suu here... (Leave empty to show the placeholder card.)"
                  className="dream-scroll w-full rounded-2xl bg-black/28 border border-white/25 p-3.5 text-sm text-white placeholder:text-pink-100/45 leading-relaxed focus:outline-none focus:border-pink-300"
                />
              </div>

              {/* Hidden Heart Secret Message */}
              <div className="rounded-2xl bg-white/8 border border-white/15 p-4 sm:p-5 space-y-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Hidden Heart Secret Message (Stage 7)
                  </h3>
                  <p className="text-xs text-pink-100/75">
                    Revealed word-for-word when she taps the large glowing magical heart.
                  </p>
                </div>
                <textarea
                  rows={4}
                  value={draftSecret}
                  onChange={(e) => setDraftSecret(e.target.value)}
                  placeholder="Write or paste your exact personal secret message here... (Leave empty to show the placeholder.)"
                  className="dream-scroll w-full rounded-2xl bg-black/28 border border-white/25 p-3.5 text-sm text-white placeholder:text-pink-100/45 leading-relaxed focus:outline-none focus:border-pink-300"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveTexts}
                  className="btn-magic inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white border border-white/50 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Letter &amp; Secret Message</span>
                </button>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: VOICE, VIDEO & OPTIONAL MUSIC ==================== */}
          {tab === "media" && (
            <div className="space-y-5">
              {/* Original Voice Recording */}
              <div className="rounded-2xl bg-white/8 border border-white/18 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                      <Mic className="w-5 h-5 text-pink-300" />
                      Original Voice Recording (Stage 7A)
                    </h3>
                    <p className="text-xs text-pink-100/75">
                      Always prioritized over background music. Never replaced with AI voice.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={voiceInputRef}
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.webm"
                      className="hidden"
                      onChange={(e) => handleUploadMedia("voice", e.target.files)}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => voiceInputRef.current?.click()}
                      className="btn-magic inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white border border-white/50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{voiceMedia ? "Replace Voice" : "Upload Voice"}</span>
                    </button>
                    {voiceMedia && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onDeleteMedia("voice");
                            showToast("ok", "Voice recording deleted.");
                          } catch (err) {
                            showToast(
                              "error",
                              err instanceof Error ? err.message : "Could not delete voice recording."
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 hover:bg-rose-500/40 px-3 py-2 text-xs font-bold text-rose-100 border border-rose-300/35"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
                {voiceMedia ? (
                  <div className="rounded-xl bg-black/25 p-3 space-y-2 border border-white/12">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-pink-100 truncate">
                        {voiceMedia.name} ({formatBytes(voiceMedia.size)})
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                          voiceMedia.source === "cloud"
                            ? "bg-emerald-500/25 text-emerald-100 border-emerald-300/45"
                            : "bg-amber-400/25 text-amber-100 border-amber-300/45"
                        }`}
                      >
                        {voiceMedia.source === "cloud" ? "Cloud ✓" : "Local Only"}
                      </span>
                    </div>
                    <audio controls src={voiceMedia.url} className="w-full h-9" />
                  </div>
                ) : (
                  <p className="text-xs text-pink-100/60 italic">
                    No voice recording uploaded yet — Stage 7A displays a graceful placeholder.
                  </p>
                )}
              </div>

              {/* ONE Personal Video */}
              <div className="rounded-2xl bg-white/8 border border-white/18 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                      <Film className="w-5 h-5 text-sky-300" />
                      ONE Personal Video Surprise (Stage 7B)
                    </h3>
                    <p className="text-xs text-pink-100/75">
                      Supports MP4 &amp; WebM • Never autoplays with sound • Recommended under
                      ~150 MB for free-plan browser storage.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/mp4,video/webm,.mp4,.webm"
                      className="hidden"
                      onChange={(e) => handleUploadMedia("video", e.target.files)}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => videoInputRef.current?.click()}
                      className="btn-magic inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white border border-white/50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{videoMedia ? "Replace Video" : "Upload Video"}</span>
                    </button>
                    {videoMedia && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onDeleteMedia("video");
                            showToast("ok", "Personal video deleted.");
                          } catch (err) {
                            showToast(
                              "error",
                              err instanceof Error ? err.message : "Could not delete personal video."
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 hover:bg-rose-500/40 px-3 py-2 text-xs font-bold text-rose-100 border border-rose-300/35"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
                {videoMedia ? (
                  <div className="rounded-xl bg-black/35 p-3 space-y-2 border border-white/12">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-sky-100 truncate">
                        {videoMedia.name} ({formatBytes(videoMedia.size)})
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                          videoMedia.source === "cloud"
                            ? "bg-emerald-500/25 text-emerald-100 border-emerald-300/45"
                            : "bg-amber-400/25 text-amber-100 border-amber-300/45"
                        }`}
                      >
                        {videoMedia.source === "cloud" ? "Cloud ✓" : "Local Only"}
                      </span>
                    </div>
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      src={videoMedia.url}
                      className="w-full max-h-56 rounded-lg bg-black object-contain"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-pink-100/60 italic">
                    No personal video uploaded yet — Stage 7B displays a cinematic placeholder.
                  </p>
                )}
              </div>

              {/* Optional Custom Background Music */}
              <div className="rounded-2xl bg-white/8 border border-white/18 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                      <Music className="w-5 h-5 text-amber-200" />
                      Background Music (Optional Custom Track)
                    </h3>
                    <p className="text-xs text-pink-100/75">
                      Currently uses a soft, royalty-free romantic pentatonic melody
                      placeholder. You may optionally upload your own properly licensed soft
                      Telugu romantic audio track.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={bgMusicInputRef}
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => handleUploadMedia("bgMusic", e.target.files)}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => bgMusicInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 text-xs font-bold text-white border border-white/25"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{bgMusicMedia ? "Replace Track" : "Upload Audio"}</span>
                    </button>
                    {bgMusicMedia && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onDeleteMedia("bgMusic");
                            showToast("ok", "Switched back to built-in romantic melody.");
                          } catch (err) {
                            showToast(
                              "error",
                              err instanceof Error ? err.message : "Could not delete background music."
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 hover:bg-rose-500/40 px-3 py-2 text-xs font-bold text-rose-100 border border-rose-300/35"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Use Default</span>
                      </button>
                    )}
                  </div>
                </div>
                {bgMusicMedia && (
                  <p className="text-xs text-amber-100 truncate">
                    Active custom track: {bgMusicMedia.name} (
                    {formatBytes(bgMusicMedia.size)})
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 4: PREVIEW ALL 8 STAGES & REPLAY ==================== */}
          {tab === "preview" && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  Preview Any Stage (Owner Only)
                </h3>
                <p className="text-xs text-pink-100/75">
                  Guests NEVER see a stage list or menu — they experience one stage at a time
                  in strict sequence (1 → 8).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {STAGE_LABELS.map((st) => {
                  const isCurrent = st.num === currentStage;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => {
                        onPreviewStage(st.num);
                        onClose();
                      }}
                      className={`rounded-2xl p-3.5 text-left transition-all border ${
                        isCurrent
                          ? "bg-gradient-to-br from-pink-500/35 to-purple-500/35 border-pink-200/75 shadow-lg"
                          : "bg-white/8 hover:bg-white/16 border-white/15"
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200">
                        Stage {st.num} {isCurrent ? "• Active" : ""}
                      </span>
                      <p className="mt-1 text-sm font-bold text-white">{st.title}</p>
                      <p className="mt-0.5 text-[11px] text-pink-100/70">{st.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-white/8 border border-white/15 p-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onReplayGame();
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white/16 hover:bg-white/26 px-4 py-2.5 text-xs sm:text-sm font-bold text-white border border-white/25"
                >
                  <Gamepad2 className="w-4 h-4 text-sky-200" />
                  <span>Replay Flying Hearts Game</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onReplayFinale();
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white/16 hover:bg-white/26 px-4 py-2.5 text-xs sm:text-sm font-bold text-white border border-white/25"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>Replay Final December 7 Animation</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetGuestProgress();
                    showToast("ok", "Guest progress reset back to Stage 1.");
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-rose-500/25 hover:bg-rose-500/40 px-4 py-2.5 text-xs sm:text-sm font-bold text-rose-100 border border-rose-300/35"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Guest Progress to Stage 1</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
