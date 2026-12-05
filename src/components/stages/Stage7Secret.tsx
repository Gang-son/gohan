import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Film,
  Heart,
  Maximize2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { MediaViewItem } from "../../types/journey";
import { Butterfly, ConfettiCanvas, PastelFlower } from "../MagicalMotifs";
import { musicEngine } from "../../utils/audioEngine";

interface Stage7SecretProps {
  voiceMedia: MediaViewItem | null;
  videoMedia: MediaViewItem | null;
  secretMessage: string;
  isLoadingMedia?: boolean;
  onMediaPriorityChange: (active: boolean) => void;
  onContinueToFinale: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export const Stage7Secret: React.FC<Stage7SecretProps> = ({
  voiceMedia,
  videoMedia,
  secretMessage,
  isLoadingMedia = false,
  onMediaPriorityChange,
  onContinueToFinale,
}) => {
  // Three connected parts inside Stage 7: voice -> video -> heart
  const [part, setPart] = useState<"voice" | "video" | "heart">("voice");

  // --- Part A: Original Voice Recording state ---
  const [voiceEnvelopeOpen, setVoiceEnvelopeOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioVolume, setAudioVolume] = useState(0.95);
  const [audioMuted, setAudioMuted] = useState(false);

  // --- Part B: Personal Video Surprise state ---
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoVolume, setVideoVolume] = useState(0.95);
  const [videoMuted, setVideoMuted] = useState(false);

  // --- Part C: Hidden Heart Secret Message state ---
  const [heartOpened, setHeartOpened] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  // Always prioritize uploaded voice recording or video over background music
  useEffect(() => {
    const anyActive = audioPlaying || videoPlaying;
    onMediaPriorityChange(anyActive);
  }, [audioPlaying, videoPlaying, onMediaPriorityChange]);

  // Clean up music ducking & pause media on unmount
  useEffect(() => {
    return () => {
      onMediaPriorityChange(false);
    };
  }, [onMediaPriorityChange]);

  // Reset audio state if voice media changes
  useEffect(() => {
    setAudioPlaying(false);
    setAudioTime(0);
    setAudioDuration(0);
  }, [voiceMedia?.url]);

  // Reset video state if video media changes
  useEffect(() => {
    setVideoPlaying(false);
    setVideoTime(0);
    setVideoDuration(0);
  }, [videoMedia?.url]);

  // Sync audio volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = audioMuted ? 0 : audioVolume;
    }
  }, [audioVolume, audioMuted]);

  // Sync video volume
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = videoMuted ? 0 : videoVolume;
      videoRef.current.muted = videoMuted;
    }
  }, [videoVolume, videoMuted]);

  const handleOpenVoiceEnvelope = () => {
    setVoiceEnvelopeOpen(true);
    if (voiceMedia && audioRef.current) {
      onMediaPriorityChange(true);
      audioRef.current.volume = audioMuted ? 0 : audioVolume;
      audioRef.current
        .play()
        .then(() => setAudioPlaying(true))
        .catch(() => {
          // Some strict mobile browsers require tapping Play button directly
          setAudioPlaying(false);
        });
    } else {
      musicEngine.playChime("sparkle");
    }
  };

  const toggleAudioPlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      onMediaPriorityChange(true);
      el.play()
        .then(() => setAudioPlaying(true))
        .catch(() => {});
    } else {
      el.pause();
      setAudioPlaying(false);
    }
  };

  const replayAudio = () => {
    const el = audioRef.current;
    if (!el) return;
    onMediaPriorityChange(true);
    el.currentTime = 0;
    setAudioTime(0);
    el.play()
      .then(() => setAudioPlaying(true))
      .catch(() => {});
  };

  const goToVideoPart = () => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
    setAudioPlaying(false);
    musicEngine.playChime("sparkle");
    setPart("video");
  };

  const toggleVideoPlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      onMediaPriorityChange(true);
      el.play()
        .then(() => setVideoPlaying(true))
        .catch(() => {});
    } else {
      el.pause();
      setVideoPlaying(false);
    }
  };

  const replayVideo = () => {
    const el = videoRef.current;
    if (!el) return;
    onMediaPriorityChange(true);
    el.currentTime = 0;
    setVideoTime(0);
    el.play()
      .then(() => setVideoPlaying(true))
      .catch(() => {});
  };

  const requestVideoFullscreen = () => {
    const el = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!el) return;
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    } else if (el.webkitEnterFullscreen) {
      el.webkitEnterFullscreen();
    }
  };

  const goToHeartPart = () => {
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    setVideoPlaying(false);
    musicEngine.playChime("sparkle");
    setPart("heart");
  };

  const openHiddenHeart = () => {
    if (heartOpened) return;
    setHeartOpened(true);
    setConfettiKey((k) => k + 1);
    musicEngine.playChime("celebrate");
  };

  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 sm:px-6 py-16 text-center overflow-hidden">
      <ConfettiCanvas active={confettiKey > 0} burstKey={confettiKey} />

      {/* Always mounted hidden/bound original audio element for reliable playback on Android tap */}
      {voiceMedia && (
        <audio
          ref={audioRef}
          src={voiceMedia.url}
          preload="metadata"
          onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
          onPlay={() => setAudioPlaying(true)}
          onPause={() => setAudioPlaying(false)}
          onEnded={() => setAudioPlaying(false)}
        />
      )}

      <div className="relative z-20 w-full max-w-2xl mx-auto flex flex-col items-center">
        <AnimatePresence mode="wait">
          {/* ==================== 7A. ORIGINAL VOICE RECORDING ==================== */}
          {part === "voice" && (
            <motion.div
              key="part-voice"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -22 }}
              transition={{ duration: 0.55 }}
              className="w-full flex flex-col items-center"
            >
              <div className="mb-3 flex items-center gap-3">
                <Butterfly size={30} variant="lavender" flapSpeed="0.35s" className="-rotate-12" />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/14 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-100 border border-white/25 backdrop-blur-md">
                  <Mic className="w-3.5 h-3.5 text-pink-200" />
                  A Voice Message For You
                </span>
                <Butterfly size={30} variant="pink" flapSpeed="0.32s" className="rotate-12" />
              </div>

              <h2 className="font-display text-2xl sm:text-4xl md:text-[2.8rem] font-bold text-white text-glow-strong leading-snug max-w-xl mb-8">
                Before you leave... there&apos;s one last thing I want you to hear.
              </h2>

              {!voiceEnvelopeOpen ? (
                /* Glowing Magical Voice Envelope */
                <div className="relative flex flex-col items-center">
                  <button
                    type="button"
                    onClick={handleOpenVoiceEnvelope}
                    className="group relative w-[275px] h-[185px] sm:w-[355px] sm:h-[230px] rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-pink-300/70"
                    aria-label="Open glowing voice recording envelope"
                  >
                    <div className="absolute -inset-6 rounded-full bg-gradient-to-r from-pink-500/45 via-purple-400/45 to-sky-400/40 blur-2xl animate-pulse" />
                    <div
                      className="relative w-full h-full rounded-2xl border border-pink-200/75 shadow-[0_20px_60px_rgba(244,114,182,0.45)] overflow-hidden transition-transform duration-300 group-hover:scale-[1.03]"
                      style={{
                        background:
                          "linear-gradient(145deg, #4c1d95 0%, #9d4edd 48%, #f472b6 100%)",
                      }}
                    >
                      <svg
                        viewBox="0 0 360 230"
                        className="absolute inset-0 w-full h-full"
                        preserveAspectRatio="none"
                      >
                        <polygon points="0,0 180,128 360,0" fill="rgba(255,255,255,0.22)" />
                        <path
                          d="M0,0 L180,128 L360,0"
                          fill="none"
                          stroke="rgba(255,240,248,0.65)"
                          strokeWidth="2"
                        />
                        <path
                          d="M0,230 L180,115 L360,230"
                          fill="rgba(255,255,255,0.08)"
                          stroke="rgba(255,240,248,0.35)"
                          strokeWidth="1.5"
                        />
                      </svg>
                      <div className="relative z-10 flex flex-col items-center justify-center h-full pt-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-pink-600 shadow-[0_0_28px_rgba(255,255,255,0.9)] animate-heart-glow">
                          <Mic className="w-7 h-7" />
                        </div>
                        <span className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-white/95">
                          Tap to Open &amp; Listen
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              ) : (
                /* Opened Original Voice Recording Player */
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="w-full max-w-lg glass-dark-dream rounded-3xl p-6 sm:p-8 border border-pink-200/40 relative overflow-hidden"
                >
                  {/* Animated glowing pulse ring when voice plays */}
                  {audioPlaying && (
                    <div
                      className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full opacity-40 blur-3xl animate-pulse"
                      style={{
                        background:
                          "radial-gradient(circle, #f472b6 0%, #a78bfa 55%, transparent 72%)",
                      }}
                    />
                  )}

                  {voiceMedia ? (
                    <div className="relative z-10 flex flex-col items-center">
                      {/* Animated waveform bars */}
                      <div
                        className="flex items-center justify-center gap-1.5 h-16 mb-5"
                        aria-hidden="true"
                      >
                        {Array.from({ length: 18 }, (_, i) => (
                          <span
                            key={i}
                            className="w-1.5 rounded-full bg-gradient-to-t from-pink-400 via-purple-300 to-amber-200 transition-all"
                            style={{
                              height: `${24 + ((i * 19) % 36)}px`,
                              transform: audioPlaying ? undefined : "scaleY(0.28)",
                              animation: audioPlaying
                                ? `eq-bar ${(0.48 + (i % 5) * 0.14).toFixed(2)}s ease-in-out ${(
                                    i * 0.06
                                  ).toFixed(2)}s infinite`
                                : "none",
                            }}
                          />
                        ))}
                      </div>

                      <p className="text-sm font-bold text-white mb-1 truncate max-w-full">
                        Original Voice Recording ❤️
                      </p>
                      <p className="text-xs text-pink-200/80 mb-5">
                        {audioPlaying
                          ? "Playing • Background music automatically paused"
                          : "Ready to play your original recording"}
                      </p>

                      {/* Scrubber */}
                      <div className="w-full flex items-center gap-3 mb-5 text-xs text-pink-100/85 font-semibold">
                        <span className="w-10 text-right">{formatTime(audioTime)}</span>
                        <input
                          type="range"
                          min={0}
                          max={audioDuration || 0}
                          step={0.1}
                          value={Math.min(audioTime, audioDuration || 0)}
                          onChange={(e) => {
                            const t = parseFloat(e.target.value);
                            setAudioTime(t);
                            if (audioRef.current) audioRef.current.currentTime = t;
                          }}
                          className="dream-slider flex-1"
                          aria-label="Voice recording progress"
                        />
                        <span className="w-10 text-left">{formatTime(audioDuration)}</span>
                      </div>

                      {/* Controls: Play/Pause, Replay, Volume */}
                      <div className="w-full flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={toggleAudioPlay}
                          className="btn-magic inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white border border-white/50"
                        >
                          {audioPlaying ? (
                            <>
                              <Pause className="w-4 h-4 fill-white" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4 fill-white" />
                              <span>Play</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={replayAudio}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-4 py-3 text-xs sm:text-sm font-bold text-white border border-white/25 transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Replay</span>
                        </button>

                        <div className="flex items-center gap-2 rounded-full bg-white/12 px-3 py-2 border border-white/20">
                          <button
                            type="button"
                            onClick={() => setAudioMuted((m) => !m)}
                            aria-label={audioMuted ? "Unmute voice recording" : "Mute voice recording"}
                            className="text-pink-100 hover:text-white"
                          >
                            {audioMuted || audioVolume === 0 ? (
                              <VolumeX className="w-4 h-4" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )}
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.02}
                            value={audioMuted ? 0 : audioVolume}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              setAudioMuted(v === 0);
                              setAudioVolume(v);
                            }}
                            className="dream-slider w-20"
                            aria-label="Voice recording volume"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Empty Placeholder — NEVER AI voice */
                    <div className="py-5 text-center">
                      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/12 border border-dashed border-pink-300/60 text-pink-200">
                        <Mic className="w-6 h-6" />
                      </div>
                      <h3 className="font-display text-2xl font-bold text-white">
                        {isLoadingMedia
                          ? "Loading Voice Message..."
                          : "Voice Message Coming Soon ❤️"}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-pink-100/80 leading-relaxed">
                        {isLoadingMedia
                          ? "Please wait a moment while your original voice recording loads."
                          : "This magical envelope holds a real personal voice recording and will play automatically once it is synced."}
                      </p>
                    </div>
                  )}

                  <div className="mt-7 pt-5 border-t border-white/15 flex justify-center">
                    <button
                      type="button"
                      onClick={goToVideoPart}
                      className="btn-magic inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm sm:text-base font-bold text-white border border-white/50"
                    >
                      <span>Open Video Surprise 🎬</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* ==================== 7B. PERSONAL VIDEO SURPRISE ==================== */}
          {part === "video" && (
            <motion.div
              key="part-video"
              initial={{ opacity: 0, y: 26, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -22 }}
              transition={{ duration: 0.55 }}
              className="w-full max-w-3xl flex flex-col items-center"
            >
              <div className="mb-3 flex items-center gap-3">
                <Butterfly size={30} variant="sky" flapSpeed="0.34s" className="-rotate-12" />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/14 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-100 border border-white/25 backdrop-blur-md">
                  <Film className="w-3.5 h-3.5 text-sky-200" />
                  Personal Video Surprise
                </span>
                <Butterfly size={30} variant="gold" flapSpeed="0.36s" className="rotate-12" />
              </div>

              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white text-glow-strong mb-6">
                A Special Video For You ❤️
              </h2>

              {/* Premium cinematic glowing frame */}
              <div className="relative w-full rounded-[28px] p-[2px] bg-gradient-to-br from-pink-300/80 via-purple-300/65 to-sky-300/80 shadow-[0_24px_75px_rgba(244,114,182,0.38)]">
                <div className="pointer-events-none absolute -top-5 -left-4 z-20 animate-petal-sway hidden sm:block">
                  <PastelFlower size={46} tint="pink" />
                </div>
                <div className="pointer-events-none absolute -bottom-5 -right-4 z-20 animate-petal-sway hidden sm:block">
                  <PastelFlower size={46} tint="lavender" />
                </div>

                <div className="rounded-[26px] bg-[#160a28]/95 p-3 sm:p-5 overflow-hidden">
                  {videoMedia ? (
                    <div>
                      <div className="relative w-full overflow-hidden rounded-2xl bg-black flex items-center justify-center max-h-[58dvh]">
                        {/* NEVER autoplay video with sound */}
                        <video
                          ref={videoRef}
                          src={videoMedia.url}
                          playsInline
                          preload="metadata"
                          onClick={toggleVideoPlay}
                          onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
                          onLoadedMetadata={(e) =>
                            setVideoDuration(e.currentTarget.duration || 0)
                          }
                          onPlay={() => setVideoPlaying(true)}
                          onPause={() => setVideoPlaying(false)}
                          onEnded={() => setVideoPlaying(false)}
                          className="w-full max-h-[56dvh] object-contain cursor-pointer"
                        />
                        {!videoPlaying && (
                          <button
                            type="button"
                            onClick={toggleVideoPlay}
                            aria-label="Play personal video"
                            className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/15 transition-colors"
                          >
                            <span className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-white/90 text-pink-600 shadow-[0_0_32px_rgba(244,114,182,0.85)] transition-transform hover:scale-105">
                              <Play className="w-8 h-8 fill-pink-600 ml-1" />
                            </span>
                          </button>
                        )}
                      </div>

                      {/* Timeline scrubber */}
                      <div className="mt-4 flex items-center gap-3 text-xs text-pink-100/85 font-semibold px-1">
                        <span className="w-10 text-right">{formatTime(videoTime)}</span>
                        <input
                          type="range"
                          min={0}
                          max={videoDuration || 0}
                          step={0.1}
                          value={Math.min(videoTime, videoDuration || 0)}
                          onChange={(e) => {
                            const t = parseFloat(e.target.value);
                            setVideoTime(t);
                            if (videoRef.current) videoRef.current.currentTime = t;
                          }}
                          className="dream-slider flex-1"
                          aria-label="Video progress"
                        />
                        <span className="w-10 text-left">{formatTime(videoDuration)}</span>
                      </div>

                      {/* Working Play, Pause, Replay, Volume, Fullscreen controls */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={toggleVideoPlay}
                            className="btn-magic inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs sm:text-sm font-bold text-white border border-white/50"
                          >
                            {videoPlaying ? (
                              <>
                                <Pause className="w-4 h-4 fill-white" />
                                <span>Pause</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-4 h-4 fill-white" />
                                <span>Play</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={replayVideo}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white/14 hover:bg-white/24 px-3.5 py-2 text-xs font-bold text-white border border-white/25"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Replay</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 border border-white/20">
                            <button
                              type="button"
                              onClick={() => setVideoMuted((m) => !m)}
                              aria-label={videoMuted ? "Unmute video" : "Mute video"}
                              className="text-pink-100 hover:text-white"
                            >
                              {videoMuted || videoVolume === 0 ? (
                                <VolumeX className="w-4 h-4" />
                              ) : (
                                <Volume2 className="w-4 h-4" />
                              )}
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.02}
                              value={videoMuted ? 0 : videoVolume}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                setVideoMuted(v === 0);
                                setVideoVolume(v);
                              }}
                              className="dream-slider w-16 sm:w-20"
                              aria-label="Video volume"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={requestVideoFullscreen}
                            className="rounded-full bg-white/14 hover:bg-white/24 p-2 text-white border border-white/25"
                            aria-label="Fullscreen video"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Attractive Empty Placeholder — NEVER replacement video */
                    <div className="aspect-video w-full rounded-2xl border-2 border-dashed border-pink-300/45 bg-gradient-to-br from-purple-950/80 via-[#2a1547] to-sky-950/75 flex flex-col items-center justify-center p-6 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/12 text-pink-200 mb-3 border border-white/25">
                        <Film className="w-7 h-7" />
                      </div>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                        {isLoadingMedia
                          ? "Loading Video Surprise..."
                          : "Personal Video Surprise ❤️"}
                      </h3>
                      <p className="mt-2 max-w-md text-xs sm:text-sm text-pink-100/80 leading-relaxed">
                        {isLoadingMedia
                          ? "Please wait a moment while your personal video loads."
                          : "This glowing cinema frame is reserved for a personal birthday video and will appear here automatically once it is synced."}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (videoRef.current && !videoRef.current.paused) {
                      videoRef.current.pause();
                    }
                    setVideoPlaying(false);
                    setPart("voice");
                  }}
                  className="rounded-full bg-white/14 hover:bg-white/24 px-5 py-3 text-xs sm:text-sm font-bold text-white border border-white/25 transition-colors"
                >
                  ← Back to Voice Message
                </button>
                <button
                  type="button"
                  onClick={goToHeartPart}
                  className="btn-magic inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm sm:text-base font-bold text-white border border-white/50"
                >
                  <span>One Last Little Secret ❤️</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ==================== 7C. HIDDEN HEART SECRET MESSAGE ==================== */}
          {part === "heart" && (
            <motion.div
              key="part-heart"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -22 }}
              transition={{ duration: 0.55 }}
              className="w-full max-w-xl flex flex-col items-center"
            >
              <div className="mb-3 flex items-center gap-3">
                <Butterfly size={30} variant="pink" flapSpeed="0.32s" className="-rotate-12" />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/14 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-100 border border-white/25 backdrop-blur-md">
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  Secret Inside The Heart
                </span>
                <Butterfly size={30} variant="gold" flapSpeed="0.36s" className="rotate-12" />
              </div>

              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white text-glow-strong mb-8">
                One last little secret... tap the heart.
              </h2>

              <AnimatePresence mode="wait">
                {!heartOpened ? (
                  <motion.button
                    key="closed-heart"
                    type="button"
                    onClick={openHiddenHeart}
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.93 }}
                    exit={{ scale: 1.85, opacity: 0 }}
                    transition={{ duration: 0.45 }}
                    className="relative flex items-center justify-center w-52 h-52 sm:w-64 sm:h-64 focus:outline-none group"
                    aria-label="Tap the glowing magical heart to reveal the secret message"
                  >
                    {/* Glowing layered aura */}
                    <span className="absolute inset-0 rounded-full bg-pink-500/35 blur-3xl animate-pulse" />
                    <span className="absolute inset-6 rounded-full bg-purple-400/35 blur-2xl animate-ping" style={{ animationDuration: "2.8s" }} />

                    {/* Large sculpted 3D SVG Heart */}
                    <svg
                      viewBox="0 0 200 185"
                      className="relative w-44 h-44 sm:w-56 sm:h-56 animate-heart-glow overflow-visible"
                    >
                      <defs>
                        <radialGradient id="magicHeartGrad" cx="35%" cy="28%" r="72%">
                          <stop offset="0%" stopColor="#fff0f7" />
                          <stop offset="28%" stopColor="#ff99cc" />
                          <stop offset="68%" stopColor="#ec4899" />
                          <stop offset="100%" stopColor="#86198f" />
                        </radialGradient>
                      </defs>
                      <path
                        d="M100 172 C100 172 14 118 14 58 C14 27 38 6 67 6 C83 6 94 14 100 24 C106 14 117 6 133 6 C162 6 186 27 186 58 C186 118 100 172 100 172 Z"
                        fill="url(#magicHeartGrad)"
                        stroke="rgba(255,255,255,0.75)"
                        strokeWidth="3"
                      />
                      {/* Glossy crystal sheen */}
                      <ellipse
                        cx="60"
                        cy="46"
                        rx="22"
                        ry="12"
                        fill="rgba(255,255,255,0.42)"
                        transform="rotate(-32 60 46)"
                      />
                      <circle cx="142" cy="40" r="5" fill="#fef08a" opacity="0.9" />
                    </svg>

                    <span className="pointer-events-none absolute font-display italic text-lg sm:text-xl font-bold text-white drop-shadow-[0_2px_8px_rgba(88,28,135,0.8)]">
                      Tap Me ✨
                    </span>
                  </motion.button>
                ) : (
                  <motion.div
                    key="opened-secret"
                    initial={{ opacity: 0, scale: 0.72, y: 18 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 170, damping: 18 }}
                    className="relative w-full glass-dark-dream rounded-3xl p-7 sm:p-10 border border-pink-200/55 shadow-[0_0_65px_rgba(244,114,182,0.45)]"
                  >
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-purple-500 text-white shadow-[0_0_24px_rgba(244,114,182,0.85)]">
                      <Heart className="w-6 h-6 fill-white" />
                    </div>

                    {secretMessage.length > 0 ? (
                      <p className="font-display text-xl sm:text-2xl md:text-[1.7rem] leading-relaxed text-pink-50 text-glow-soft whitespace-pre-wrap break-words">
                        {secretMessage}
                      </p>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-pink-300/50 bg-white/8 px-5 py-6">
                        <p className="font-display text-xl sm:text-2xl font-bold text-white">
                          {isLoadingMedia
                            ? "Loading Secret Message..."
                            : "A Little Secret Held With Love ❤️"}
                        </p>
                        <p className="mt-2 text-xs sm:text-sm text-pink-100/80 leading-relaxed">
                          {isLoadingMedia
                            ? "Please wait a moment while your secret message loads."
                            : "This glowing heart is reserved for a personal secret message and will reveal it automatically once it is synced."}
                        </p>
                      </div>
                    )}

                    <div className="mt-8 flex flex-col items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          musicEngine.playChime("celebrate");
                          onContinueToFinale();
                        }}
                        className="btn-magic inline-flex items-center gap-2.5 rounded-full px-9 py-4 text-base sm:text-lg font-bold text-white border border-white/60 shadow-[0_0_40px_rgba(244,114,182,0.6)]"
                      >
                        <span>Enter the Grand Celebration ❤️🎂</span>
                        <ArrowRight className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setPart("video")}
                className="mt-6 text-xs text-pink-100/70 hover:text-white underline underline-offset-4 transition-colors"
              >
                ← Return to video surprise
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
