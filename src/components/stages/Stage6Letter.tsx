import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Heart, MailOpen, Sparkles } from "lucide-react";
import { Butterfly, PastelFlower } from "../MagicalMotifs";
import { musicEngine } from "../../utils/audioEngine";

interface Stage6LetterProps {
  letterText: string;
  isLoadingMedia?: boolean;
  onContinue: () => void;
}

export const Stage6Letter: React.FC<Stage6LetterProps> = ({
  letterText,
  isLoadingMedia = false,
  onContinue,
}) => {
  const [phase, setPhase] = useState<"sealed" | "opening" | "unfolded">("sealed");
  const hasRealLetter = letterText.length > 0;

  const handleOpenEnvelope = () => {
    if (phase !== "sealed") return;
    musicEngine.playChime("sparkle");
    setPhase("opening");
    window.setTimeout(() => {
      setPhase("unfolded");
      musicEngine.playChime("heart");
    }, 880);
  };

  const handleRefold = () => {
    setPhase("sealed");
  };

  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 sm:px-6 py-16 text-center overflow-hidden">
      <div className="relative z-20 w-full max-w-2xl mx-auto flex flex-col items-center">
        {/* Top subtitle */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-3 flex items-center gap-3"
        >
          <Butterfly size={30} variant="pink" flapSpeed="0.36s" className="-rotate-12" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-100 border border-white/25 backdrop-blur-md">
            <MailOpen className="w-3.5 h-3.5 text-pink-200" />
            A Letter From The Heart
          </span>
          <Butterfly size={30} variant="lavender" flapSpeed="0.33s" className="rotate-12" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-3xl sm:text-5xl font-bold text-white text-glow-strong mb-8"
        >
          My Personal Birthday Letter ❤️
        </motion.h2>

        <AnimatePresence mode="wait">
          {phase !== "unfolded" ? (
            /* SEALED / OPENING ANIMATED ENVELOPE */
            <motion.div
              key="envelope"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -25 }}
              transition={{ duration: 0.55 }}
              className="relative flex flex-col items-center"
            >
              {/* Decorative flowers hugging envelope */}
              <div className="pointer-events-none absolute -top-8 -left-6 sm:-left-10 z-10 animate-petal-sway">
                <PastelFlower size={56} tint="pink" />
              </div>
              <div
                className="pointer-events-none absolute -bottom-6 -right-6 sm:-right-10 z-10 animate-petal-sway"
                style={{ animationDelay: "1.2s" }}
              >
                <PastelFlower size={60} tint="lavender" />
              </div>

              <button
                type="button"
                onClick={handleOpenEnvelope}
                className="group relative w-[290px] h-[200px] sm:w-[390px] sm:h-[260px] focus:outline-none focus-visible:ring-4 focus-visible:ring-pink-200/70 rounded-2xl"
                style={{ perspective: "1000px" }}
                aria-label="Open birthday letter envelope"
              >
                {/* Soft glowing halo behind envelope */}
                <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-pink-400/40 via-purple-400/35 to-sky-300/40 blur-2xl group-hover:opacity-100 opacity-75 transition-opacity" />

                {/* Envelope back base */}
                <div
                  className="relative w-full h-full rounded-2xl shadow-2xl overflow-hidden border border-pink-100/70"
                  style={{
                    background:
                      "linear-gradient(155deg, #ffe7f3 0%, #f7d6ee 52%, #e4d4fc 100%)",
                  }}
                >
                  {/* Inner letter sliding up when opening */}
                  <motion.div
                    initial={{ y: 28 }}
                    animate={phase === "opening" ? { y: -115 } : { y: 28 }}
                    transition={{ duration: 0.72, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute left-5 right-5 top-6 bottom-6 rounded-xl bg-[#fffdf9] shadow-md border border-amber-100 flex flex-col items-center justify-start pt-5 px-4"
                  >
                    <span className="font-script text-2xl sm:text-3xl text-pink-500">
                      For Spect Suu ❤️
                    </span>
                    <div className="mt-3 w-4/5 space-y-2 opacity-40">
                      <div className="h-1.5 rounded-full bg-purple-300" />
                      <div className="h-1.5 rounded-full bg-pink-300 w-5/6 mx-auto" />
                      <div className="h-1.5 rounded-full bg-purple-200 w-2/3 mx-auto" />
                    </div>
                  </motion.div>

                  {/* Left & right side envelope flaps */}
                  <svg
                    viewBox="0 0 400 260"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                    preserveAspectRatio="none"
                  >
                    <polygon points="0,0 200,140 0,260" fill="#fce4f2" opacity="0.96" />
                    <polygon points="400,0 200,140 400,260" fill="#f5dbf0" opacity="0.96" />
                    <polygon points="0,260 200,122 400,260" fill="#fff0f8" />
                    <path
                      d="M0,260 L200,122 L400,260"
                      fill="none"
                      stroke="rgba(219, 145, 195, 0.45)"
                      strokeWidth="1.8"
                    />
                  </svg>

                  {/* Animated top triangular flap */}
                  <motion.div
                    initial={{ rotateX: 0 }}
                    animate={phase === "opening" ? { rotateX: -175 } : { rotateX: 0 }}
                    transition={{ duration: 0.55, ease: "easeInOut" }}
                    style={{
                      transformOrigin: "top center",
                      transformStyle: "preserve-3d",
                    }}
                    className="pointer-events-none absolute top-0 left-0 right-0 h-[58%] z-10"
                  >
                    <svg
                      viewBox="0 0 400 155"
                      className="w-full h-full drop-shadow-md"
                      preserveAspectRatio="none"
                    >
                      <polygon points="0,0 400,0 200,148" fill="#ffd9ec" />
                      <path
                        d="M0,0 L200,148 L400,0"
                        fill="none"
                        stroke="rgba(255,255,255,0.85)"
                        strokeWidth="2"
                      />
                    </svg>
                  </motion.div>

                  {/* Wax Heart Seal */}
                  <motion.div
                    animate={
                      phase === "opening"
                        ? { scale: 0, opacity: 0 }
                        : { scale: [1, 1.09, 1] }
                    }
                    transition={
                      phase === "opening"
                        ? { duration: 0.25 }
                        : { duration: 2.1, repeat: Infinity, ease: "easeInOut" }
                    }
                    className="absolute top-[52%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full shadow-[0_8px_22px_rgba(190,24,93,0.45)] border-2 border-pink-100/80"
                    style={{
                      background:
                        "radial-gradient(circle at 35% 30%, #f472b6 0%, #db2777 65%, #9d174d 100%)",
                    }}
                  >
                    <Heart className="w-7 h-7 text-pink-50 fill-pink-50" />
                  </motion.div>
                </div>
              </button>

              <p className="mt-7 inline-flex items-center gap-2 text-sm sm:text-base text-pink-100 font-semibold animate-pulse">
                <Sparkles className="w-4 h-4 text-amber-200" />
                <span>
                  {phase === "opening"
                    ? "Unfolding your letter..."
                    : "Tap the heart seal to open your letter"}
                </span>
              </p>
            </motion.div>
          ) : (
            /* UNFOLDED PERSONAL STATIONERY LETTER */
            <motion.div
              key="letter-sheet"
              initial={{ opacity: 0, scaleY: 0.35, y: 30 }}
              animate={{ opacity: 1, scaleY: 1, y: 0 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "top center" }}
              className="relative w-full"
            >
              {/* Floating flowers & butterflies framing the unfolded letter */}
              <div className="pointer-events-none absolute -top-6 -left-3 sm:-left-7 z-20 animate-petal-sway">
                <PastelFlower size={54} tint="pink" />
              </div>
              <div
                className="pointer-events-none absolute -top-5 -right-3 sm:-right-6 z-20 animate-float-gentle"
              >
                <Butterfly size={42} variant="gold" flapSpeed="0.34s" />
              </div>
              <div
                className="pointer-events-none absolute -bottom-6 -right-3 sm:-right-7 z-20 animate-petal-sway"
                style={{ animationDelay: "1s" }}
              >
                <PastelFlower size={58} tint="lavender" />
              </div>
              <div
                className="pointer-events-none absolute -bottom-5 -left-2 sm:-left-6 z-20 animate-petal-sway"
                style={{ animationDelay: "2s" }}
              >
                <PastelFlower size={42} tint="sky" />
              </div>

              {/* Warm ivory letter paper */}
              <div
                className="relative rounded-3xl px-6 py-8 sm:px-12 sm:py-11 text-left shadow-[0_30px_80px_rgba(25,8,48,0.45)] border border-pink-200/80"
                style={{
                  background:
                    "linear-gradient(180deg, #fffdf9 0%, #fff8fb 55%, #fbf7ff 100%)",
                }}
              >
                {/* Delicate inner border line */}
                <div className="pointer-events-none absolute inset-3 sm:inset-4 rounded-2xl border border-pink-200/55" />

                <div className="relative z-10">
                  <div className="flex items-center justify-between border-b border-pink-200/60 pb-4 mb-6">
                    <span className="font-script text-3xl sm:text-4xl text-pink-600 leading-none">
                      Dearest Spect Suu,
                    </span>
                    <Heart className="w-5 h-5 text-pink-400 fill-pink-300 shrink-0" />
                  </div>

                  {hasRealLetter ? (
                    /* Displays original uploaded letter EXACTLY as entered — never rewritten, shortened or corrected */
                    <div className="dream-scroll max-h-[52dvh] overflow-y-auto pr-2 font-display text-lg sm:text-[1.32rem] leading-[1.85] text-purple-950 whitespace-pre-wrap break-words">
                      {letterText}
                    </div>
                  ) : (
                    /* Honest empty placeholder until actual personal letter is uploaded */
                    <div className="rounded-2xl border-2 border-dashed border-pink-200 bg-pink-50/55 px-5 py-10 text-center">
                      <Heart className="mx-auto w-9 h-9 text-pink-300 fill-pink-100 mb-3" />
                      <p className="font-display text-xl sm:text-2xl font-semibold text-purple-900">
                        {isLoadingMedia
                          ? "Opening your letter..."
                          : "A Special Letter Is Waiting Here ❤️"}
                      </p>
                      <p className="mt-2 max-w-md mx-auto text-xs sm:text-sm text-purple-800/75 leading-relaxed">
                        {isLoadingMedia
                          ? "Please wait a moment while your personal message loads."
                          : "This keepsake page is reserved for your original handwritten birthday letter and will appear here as soon as it is synced."}
                      </p>
                    </div>
                  )}

                  <div className="mt-6 pt-4 border-t border-pink-200/60 flex items-center justify-between text-xs text-purple-700/70">
                    <span className="font-script text-2xl text-pink-500">
                      Forever yours ❤️
                    </span>
                    <button
                      type="button"
                      onClick={handleRefold}
                      className="rounded-full px-3 py-1 hover:bg-pink-100 text-purple-700 font-semibold transition-colors"
                    >
                      Refold Envelope
                    </button>
                  </div>
                </div>
              </div>

              {/* Continue to Stage 7 */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45 }}
                className="mt-9 flex justify-center"
              >
                <button
                  type="button"
                  onClick={() => {
                    musicEngine.playChime("sparkle");
                    onContinue();
                  }}
                  className="btn-magic inline-flex items-center gap-2.5 rounded-full px-9 py-4 text-base sm:text-lg font-bold text-white border border-white/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-pink-200/70"
                >
                  <span>Continue to Secret Surprise ❤️</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
