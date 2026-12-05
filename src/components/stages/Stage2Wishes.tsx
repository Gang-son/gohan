import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import { Butterfly } from "../MagicalMotifs";
import { musicEngine } from "../../utils/audioEngine";

interface Stage2WishesProps {
  onContinue: () => void;
}

const WISH_LINES = [
  {
    text: "May your smile always shine brighter than a sky full of birthday stars.",
    accent: "✨",
  },
  {
    text: "Every single moment with you turns ordinary days into soft, unforgettable magic.",
    accent: "🦋",
  },
  {
    text: "Wishing you endless laughter, warm hugs, peaceful dreams, and every happiness your heart holds.",
    accent: "🌸",
  },
  {
    text: "Today belongs completely to you — the sweetest soul who makes the world glow.",
    accent: "💖",
  },
];

const BALLOONS = [
  { id: 1, left: "6%", color: "#f9a8d4", sheen: "#fce7f3", size: 58, delay: 0, dur: 6.2 },
  { id: 2, left: "16%", color: "#c4b5fd", sheen: "#ede9fe", size: 48, delay: 1.2, dur: 7.4 },
  { id: 3, left: "82%", color: "#93c5fd", sheen: "#e0f2fe", size: 54, delay: 0.6, dur: 6.8 },
  { id: 4, left: "91%", color: "#f472b6", sheen: "#fbcfe8", size: 46, delay: 1.9, dur: 7.1 },
  { id: 5, left: "28%", color: "#fde68a", sheen: "#fef9c3", size: 40, delay: 2.3, dur: 8.1 },
  { id: 6, left: "72%", color: "#d8b4fe", sheen: "#f3e8ff", size: 44, delay: 1.5, dur: 7.6 },
];

export const Stage2Wishes: React.FC<Stage2WishesProps> = ({ onContinue }) => {
  const [poppedIds, setPoppedIds] = useState<number[]>([]);

  const handlePop = (id: number) => {
    if (poppedIds.includes(id)) return;
    setPoppedIds((prev) => [...prev, id]);
    musicEngine.playChime("sparkle");
    window.setTimeout(() => {
      setPoppedIds((prev) => prev.filter((x) => x !== id));
    }, 3200);
  };

  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 sm:px-6 py-16 text-center overflow-hidden">
      {/* Interactive floating pastel balloons */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10">
        {BALLOONS.map((b) => {
          const isPopped = poppedIds.includes(b.id);
          return (
            <motion.button
              key={b.id}
              type="button"
              onClick={() => handlePop(b.id)}
              aria-label="Pop floating birthday balloon"
              className="pointer-events-auto absolute bottom-[12%] sm:bottom-[16%] focus:outline-none hidden sm:block"
              style={{ left: b.left }}
              animate={
                isPopped
                  ? { scale: [1, 1.45, 0], opacity: [1, 0.8, 0] }
                  : {
                      y: [0, -34, -12, -44, 0],
                      x: [0, 10, -8, 6, 0],
                      rotate: [-4, 4, -3, 3, -4],
                      opacity: 0.9,
                      scale: 1,
                    }
              }
              transition={
                isPopped
                  ? { duration: 0.35 }
                  : {
                      duration: b.dur,
                      delay: b.delay,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
              }
            >
              <svg
                width={b.size}
                height={b.size * 1.9}
                viewBox="0 0 60 115"
                style={{ filter: `drop-shadow(0 8px 16px ${b.color}66)` }}
              >
                <ellipse cx="30" cy="36" rx="25" ry="31" fill={b.color} opacity="0.92" />
                <ellipse
                  cx="21"
                  cy="24"
                  rx="7"
                  ry="12"
                  fill={b.sheen}
                  opacity="0.7"
                  transform="rotate(-18 21 24)"
                />
                <polygon points="27,66 33,66 30,72" fill={b.color} />
                <path
                  d="M30 72 Q22 86 31 96 Q38 106 28 114"
                  fill="none"
                  stroke="rgba(255,255,255,0.65)"
                  strokeWidth="1.4"
                />
              </svg>
            </motion.button>
          );
        })}
      </div>

      {/* Main Content Card */}
      <div className="relative z-20 w-full max-w-2xl mx-auto flex flex-col items-center">
        {/* Top butterfly emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-3 flex items-center gap-3"
        >
          <Butterfly size={34} variant="gold" flapSpeed="0.32s" className="-rotate-12" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-amber-100 border border-white/25 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            A Birthday Wish For You
          </span>
          <Butterfly size={34} variant="sky" flapSpeed="0.36s" className="rotate-12" />
        </motion.div>

        {/* Exact required headline */}
        <motion.h1
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-4xl sm:text-6xl md:text-[4.2rem] font-bold leading-[1.1] text-white text-glow-strong"
        >
          Happy Birthday Spect Suu{" "}
          <span className="inline-block animate-heart-glow">❤️</span>
        </motion.h1>

        {/* Compact mobile balloon row */}
        <div className="flex sm:hidden items-center justify-center gap-4 mt-4 opacity-90">
          {["#f9a8d4", "#c4b5fd", "#93c5fd", "#fde68a"].map((col, idx) => (
            <motion.div
              key={col}
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 2.8 + idx * 0.4, repeat: Infinity, ease: "easeInOut" }}
            >
              <svg width="26" height="44" viewBox="0 0 60 100">
                <ellipse cx="30" cy="34" rx="24" ry="30" fill={col} />
                <ellipse cx="21" cy="23" rx="6" ry="10" fill="#fff" opacity="0.55" />
                <path d="M30 65 Q25 82 32 98" stroke="rgba(255,255,255,0.7)" strokeWidth="2" fill="none" />
              </svg>
            </motion.div>
          ))}
        </div>

        {/* Animated wish lines */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.8 }}
          className="mt-6 sm:mt-8 w-full glass-dream rounded-3xl p-5 sm:p-8 space-y-4 text-left sm:text-center"
        >
          {WISH_LINES.map((wish, idx) => (
            <motion.div
              key={wish.text}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 + idx * 0.35, duration: 0.7 }}
              className="relative flex sm:flex-col items-start sm:items-center gap-3 sm:gap-1.5 rounded-2xl bg-white/10 px-4 py-3.5 border border-white/15"
            >
              <span className="text-lg sm:text-xl shrink-0">{wish.accent}</span>
              <p className="text-sm sm:text-base md:text-[1.06rem] leading-relaxed text-pink-50 font-medium">
                {wish.text}
              </p>
            </motion.div>
          ))}

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.0, duration: 0.8 }}
            className="pt-2 flex items-center justify-center gap-2 text-pink-100/90 text-sm italic font-display text-lg"
          >
            <Heart className="w-4 h-4 fill-pink-300 text-pink-200 animate-pulse" />
            <span>And this is only the beginning of your surprise...</span>
            <Heart className="w-4 h-4 fill-pink-300 text-pink-200 animate-pulse" />
          </motion.div>
        </motion.div>

        {/* Continue button */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.3, duration: 0.7 }}
          className="mt-8 sm:mt-9"
        >
          <button
            type="button"
            onClick={() => {
              musicEngine.playChime("sparkle");
              onContinue();
            }}
            className="btn-magic inline-flex items-center gap-2.5 rounded-full px-9 py-4 text-base sm:text-lg font-bold text-white border border-white/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-pink-200/70"
          >
            <span>Continue</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          <p className="mt-3 text-xs text-pink-100/65 hidden sm:block">
            Tip: Tap any floating balloon for a little sparkle ✨
          </p>
        </motion.div>
      </div>
    </section>
  );
};
