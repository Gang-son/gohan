import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Heart,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import type { PhotoViewItem } from "../../types/journey";
import { Butterfly, PastelFlower } from "../MagicalMotifs";
import { musicEngine } from "../../utils/audioEngine";

interface Stage4GalleryProps {
  photos: PhotoViewItem[];
  isLoadingMedia?: boolean;
  onContinue: () => void;
}

const ROTATIONS = [-4.2, 3.1, -2.1, 4.4, -3.5, 2.2, -1.8, 3.8, -4.5, 2.7];
const TAPE_COLORS = [
  "rgba(249, 168, 212, 0.72)",
  "rgba(196, 181, 253, 0.72)",
  "rgba(147, 197, 253, 0.72)",
  "rgba(253, 230, 138, 0.74)",
];

const PLACEHOLDER_FRAMES = [
  { id: "ph-1", label: "Memory Waiting...", rot: -4.2, sizeClass: "w-[225px] sm:w-[250px]", aspect: "aspect-[4/5]" },
  { id: "ph-2", label: "Your Favorite Smile", rot: 3.4, sizeClass: "w-[240px] sm:w-[290px]", aspect: "aspect-[4/3]" },
  { id: "ph-3", label: "Sweet Moment", rot: -2.4, sizeClass: "w-[215px] sm:w-[235px]", aspect: "aspect-square" },
  { id: "ph-4", label: "Cherished Photo", rot: 4.1, sizeClass: "w-[230px] sm:w-[265px]", aspect: "aspect-[4/5]" },
];

export const Stage4Gallery: React.FC<Stage4GalleryProps> = ({
  photos,
  isLoadingMedia = false,
  onContinue,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const openPhoto = (idx: number) => {
    setActiveIndex(idx);
    musicEngine.playChime("sparkle");
  };

  const closeViewer = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const showPrev = useCallback(() => {
    setActiveIndex((idx) => {
      if (idx === null || photos.length === 0) return null;
      return (idx - 1 + photos.length) % photos.length;
    });
  }, [photos.length]);

  const showNext = useCallback(() => {
    setActiveIndex((idx) => {
      if (idx === null || photos.length === 0) return null;
      return (idx + 1) % photos.length;
    });
  }, [photos.length]);

  // If photos are deleted from Owner Dashboard while lightbox is open, clamp safely
  useEffect(() => {
    if (activeIndex !== null && activeIndex >= photos.length) {
      setActiveIndex(photos.length > 0 ? photos.length - 1 : null);
    }
  }, [activeIndex, photos.length]);

  // Keyboard navigation in full-screen photo viewer
  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, closeViewer, showPrev, showNext]);

  // Varied Polaroid frame widths for authentic organic scrapbook collage feel
  const getSizeClass = (idx: number): string => {
    const pattern = idx % 5;
    if (pattern === 1) return "w-[270px] sm:w-[305px] md:w-[325px]"; // Feature wide/large
    if (pattern === 3) return "w-[225px] sm:w-[240px] md:w-[250px]"; // Cozy compact
    if (pattern === 4) return "w-[255px] sm:w-[285px] md:w-[295px]"; // Medium-large
    return "w-[240px] sm:w-[260px] md:w-[272px]"; // Classic
  };

  const activePhoto = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-start px-4 sm:px-8 pt-16 sm:pt-20 pb-20 text-center">
      <div className="relative z-20 w-full max-w-6xl mx-auto flex flex-col items-center">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-3 flex items-center gap-3"
        >
          <Butterfly size={32} variant="pink" flapSpeed="0.35s" className="-rotate-12" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-100 border border-white/25 backdrop-blur-md">
            <Camera className="w-3.5 h-3.5 text-pink-200" />
            Polaroid Memory Collage
          </span>
          <Butterfly size={32} variant="sky" flapSpeed="0.32s" className="rotate-12" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="font-display text-3xl sm:text-5xl md:text-6xl font-bold text-white text-glow-strong"
        >
          Our Sweetest Memories ❤️
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mt-2.5 max-w-xl text-sm sm:text-base text-pink-50/90"
        >
          {photos.length > 0
            ? `Tap any of your ${photos.length} Polaroid ${
                photos.length === 1 ? "photograph" : "photographs"
              } to open it in full-screen original quality.`
            : "A dreamy scrapbook reserved exclusively for your real personal photographs."}
        </motion.p>

        {/* POLAROID SCRAPBOOK COLLAGE */}
        {photos.length > 0 ? (
          <div className="mt-10 sm:mt-12 w-full flex flex-wrap items-center justify-center gap-7 sm:gap-9 md:gap-10 px-2">
            {photos.map((photo, idx) => {
              const rot = ROTATIONS[idx % ROTATIONS.length];
              const tapeColor = TAPE_COLORS[idx % TAPE_COLORS.length];
              const yOffset = idx % 3 === 1 ? -10 : idx % 3 === 2 ? 12 : 0;

              return (
                <motion.figure
                  key={photo.id}
                  initial={{ opacity: 0, y: 34, rotate: rot * 1.5, scale: 0.92 }}
                  animate={{ opacity: 1, y: yOffset, rotate: rot, scale: 1 }}
                  transition={{
                    delay: Math.min(idx * 0.08, 0.9),
                    duration: 0.65,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={{
                    rotate: 0,
                    scale: 1.05,
                    y: yOffset - 8,
                    zIndex: 30,
                  }}
                  onClick={() => openPhoto(idx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openPhoto(idx);
                    }
                  }}
                  aria-label={`View photograph ${idx + 1} full screen`}
                  className={`polaroid-frame group relative cursor-pointer rounded-[4px] p-3 sm:p-3.5 pb-11 sm:pb-12 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-pink-300 ${getSizeClass(
                    idx
                  )}`}
                >
                  {/* Translucent pastel washi tape at top */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-20 rounded-[2px] shadow-sm backdrop-blur-[1px]"
                    style={{
                      background: tapeColor,
                      transform: `translateX(-50%) rotate(${idx % 2 === 0 ? -3 : 3}deg)`,
                    }}
                  />

                  {/* Subtle corner decorative butterfly or flower on select frames */}
                  {idx % 4 === 0 && (
                    <div className="pointer-events-none absolute -top-4 -right-4 z-10 opacity-90">
                      <Butterfly size={28} variant={idx % 8 === 0 ? "pink" : "lavender"} flapSpeed="0.42s" />
                    </div>
                  )}
                  {idx % 4 === 2 && (
                    <div className="pointer-events-none absolute -bottom-3 -left-3 z-10 opacity-85">
                      <PastelFlower size={30} tint="pink" />
                    </div>
                  )}

                  {/* Original photograph rendered individually without distortion */}
                  <div className="relative w-full overflow-hidden rounded-[2px] bg-pink-50 flex items-center justify-center max-h-[360px]">
                    <img
                      src={photo.url}
                      alt={photo.caption?.trim() || `Personal birthday memory ${idx + 1}`}
                      loading="lazy"
                      className="w-full h-auto max-h-[360px] object-cover block transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-purple-950/0 group-hover:bg-purple-950/15 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity rounded-full bg-white/90 text-purple-900 p-2 shadow-md">
                        <ZoomIn className="w-4 h-4" />
                      </span>
                    </div>
                  </div>

                  {/* Polaroid handwritten-style caption bottom margin */}
                  <figcaption className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span className="font-script text-xl sm:text-2xl text-purple-900/90 truncate leading-none pt-1">
                      {photo.caption?.trim() || `Memory #${idx + 1}`}
                    </span>
                    <Heart className="w-3.5 h-3.5 shrink-0 text-pink-400 fill-pink-300" />
                  </figcaption>
                </motion.figure>
              );
            })}
          </div>
        ) : (
          /* Beautiful Empty Polaroid Placeholders — NEVER fake/substitute people photos */
          <div className="mt-9 w-full flex flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 px-2">
              {PLACEHOLDER_FRAMES.map((ph, idx) => (
                <motion.div
                  key={ph.id}
                  initial={{ opacity: 0, y: 24, rotate: ph.rot }}
                  animate={{ opacity: 1, y: 0, rotate: ph.rot }}
                  transition={{ delay: idx * 0.1, duration: 0.6 }}
                  className={`polaroid-frame relative rounded-[4px] p-3 pb-10 ${ph.sizeClass}`}
                >
                  <span
                    className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-16 rounded-[2px]"
                    style={{ background: TAPE_COLORS[idx % TAPE_COLORS.length] }}
                  />
                  <div
                    className={`w-full ${ph.aspect} rounded-[2px] border-2 border-dashed border-pink-200/90 bg-gradient-to-br from-pink-50 via-purple-50 to-sky-50 flex flex-col items-center justify-center p-4 text-center`}
                  >
                    <div className="w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center mb-2.5">
                      <Heart className="w-5 h-5 text-pink-300 fill-pink-100" />
                    </div>
                    <p className="text-xs font-semibold text-purple-800/75">
                      Photo Placeholder
                    </p>
                    <p className="mt-1 text-[11px] text-purple-600/60">
                      Original photo will appear here
                    </p>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between px-0.5">
                    <span className="font-script text-xl text-purple-800/70">
                      {ph.label}
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-pink-300" />
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-8 glass-dream rounded-2xl px-5 py-4 max-w-lg text-center">
              <p className="text-xs sm:text-sm text-pink-50/90 leading-relaxed">
                {isLoadingMedia
                  ? "Loading your precious Polaroid memories..."
                  : "Your personal Polaroid memories are reserved for this space and will appear here as soon as they are synced."}
              </p>
            </div>
          </div>
        )}

        {/* Continue button to Stage 5 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="mt-12 sm:mt-14"
        >
          <button
            type="button"
            onClick={() => {
              musicEngine.playChime("sparkle");
              onContinue();
            }}
            className="btn-magic inline-flex items-center gap-2.5 rounded-full px-9 py-4 text-base sm:text-lg font-bold text-white border border-white/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-pink-200/70"
          >
            <span>Play a Little Surprise Game ❤️</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </motion.div>
      </div>

      {/* FULL-SCREEN LIGHTBOX VIEWER */}
      <AnimatePresence>
        {activePhoto && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#140826]/92 backdrop-blur-xl p-3 sm:p-6"
            onClick={closeViewer}
            onTouchStart={(e) => {
              touchStartX.current = e.changedTouches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const diff = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(diff) > 45 && photos.length > 1) {
                if (diff > 0) showPrev();
                else showNext();
              }
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Full screen photo viewer"
          >
            {/* Top bar with counter and working Close button */}
            <div
              className="absolute top-3 left-3 right-3 sm:top-5 sm:left-6 sm:right-6 flex items-center justify-between z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="rounded-full bg-white/15 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white border border-white/25 backdrop-blur-md">
                {activeIndex + 1} / {photos.length}
              </span>
              <button
                type="button"
                onClick={closeViewer}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/20 hover:bg-white/35 px-4 py-2 text-xs sm:text-sm font-bold text-white border border-white/35 backdrop-blur-md transition-colors"
                aria-label="Close photo viewer"
              >
                <X className="w-4 h-4" />
                <span>Close</span>
              </button>
            </div>

            {/* Previous button */}
            {photos.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-10 rounded-full bg-white/18 hover:bg-white/35 p-3 sm:p-3.5 text-white border border-white/30 backdrop-blur-md transition-all active:scale-95"
                aria-label="Previous photograph"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {/* Next button */}
            {photos.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-10 rounded-full bg-white/18 hover:bg-white/35 p-3 sm:p-3.5 text-white border border-white/30 backdrop-blur-md transition-all active:scale-95"
                aria-label="Next photograph"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}

            {/* Original Quality Image inside refined Polaroid mat */}
            <motion.div
              key={activePhoto.id}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-[92vw] max-h-[82dvh] flex flex-col items-center bg-white rounded-md p-2.5 sm:p-4 pb-5 shadow-2xl"
            >
              <img
                src={activePhoto.url}
                alt={activePhoto.caption?.trim() || `Memory ${activeIndex + 1}`}
                className="max-w-full max-h-[70dvh] w-auto h-auto object-contain rounded-[2px]"
              />
              <div className="mt-3 flex items-center justify-center gap-2 text-purple-900">
                <span className="font-script text-2xl sm:text-3xl leading-none">
                  {activePhoto.caption?.trim() || `Memory #${activeIndex + 1}`}
                </span>
                <Heart className="w-4 h-4 text-pink-500 fill-pink-400" />
              </div>
            </motion.div>

            {/* Mobile bottom prev/next helper bar */}
            {photos.length > 1 && (
              <div
                className="mt-4 flex sm:hidden items-center gap-4"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={showPrev}
                  className="rounded-full bg-white/20 px-4 py-1.5 text-xs font-bold text-white border border-white/25"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  className="rounded-full bg-white/20 px-4 py-1.5 text-xs font-bold text-white border border-white/25"
                >
                  Next →
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
