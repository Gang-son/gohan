import React from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Butterfly, PastelFlower } from "../MagicalMotifs";

interface Stage1WelcomeProps {
  onBegin: () => void;
}

export const Stage1Welcome: React.FC<Stage1WelcomeProps> = ({ onBegin }) => {
  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-5 py-12 text-center overflow-hidden">
      {/* Radiant halo aura behind title */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-[680px] h-[92vw] max-w-[680px] rounded-full opacity-45 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,214,238,0.62) 0%, rgba(196,181,253,0.34) 42%, transparent 72%)",
        }}
      />

      {/* Orbiting subtle luminous ring */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 0.32, scale: 1 }}
        transition={{ duration: 1.8, ease: "easeOut" }}
        className="pointer-events-none absolute w-[300px] h-[300px] sm:w-[490px] sm:h-[490px] rounded-full border border-white/30 animate-aura-spin"
        style={{
          boxShadow: "0 0 60px rgba(255, 182, 217, 0.25)",
        }}
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-amber-200 shadow-[0_0_16px_#fde68a]" />
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-pink-200 shadow-[0_0_14px_#f9a8d4]" />
      </motion.div>

      {/* Main focal centerpiece */}
      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
        {/* Accent butterflies framing the opening */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.8 }}
          animate={{ opacity: 1, y: [0, -10, 0], scale: 1 }}
          transition={{
            opacity: { duration: 1.1 },
            y: { duration: 4.4, repeat: Infinity, ease: "easeInOut" },
          }}
          className="mb-4 sm:mb-6 flex items-center justify-center gap-4"
        >
          <Butterfly size={38} variant="lavender" flapSpeed="0.36s" className="-rotate-12" />
          <div className="relative flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20">
            <div className="absolute inset-0 rounded-full bg-pink-300/30 blur-xl animate-pulse" />
            <PastelFlower size={74} tint="cream" className="animate-petal-sway" />
          </div>
          <Butterfly size={42} variant="pink" flapSpeed="0.31s" className="rotate-12" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.9 }}
          className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs sm:text-sm font-medium tracking-[0.2em] uppercase text-pink-100 backdrop-blur-md border border-white/25"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-200" />
          <span>Made with all my heart</span>
          <Sparkles className="w-3.5 h-3.5 text-amber-200" />
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.45, duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-4xl sm:text-6xl md:text-7xl font-bold leading-[1.12] tracking-tight text-white text-glow-strong px-2"
        >
          Welcome to a Little World of Magic{" "}
          <span className="inline-block animate-heart-glow">❤️</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 1 }}
          className="mt-5 sm:mt-6 max-w-lg text-base sm:text-lg text-pink-50/90 leading-relaxed font-medium"
        >
          Close your eyes for a breath, turn your sound up softly, and step into a birthday
          surprise crafted just for you.
        </motion.p>

        {/* Animated primary button */}
        <motion.div
          initial={{ opacity: 0, y: 22, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 1.15, duration: 0.9, ease: "easeOut" }}
          className="mt-9 sm:mt-11 relative"
        >
          <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-pink-400/50 via-purple-400/50 to-sky-300/50 blur-xl opacity-75 animate-pulse" />
          <button
            type="button"
            onClick={onBegin}
            className="btn-magic relative inline-flex items-center gap-3 rounded-full px-8 sm:px-11 py-4 sm:py-4.5 text-base sm:text-lg font-bold tracking-wide text-white border border-white/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-pink-200/70"
          >
            <span>Begin Your Surprise ❤️</span>
          </button>
        </motion.div>

        {/* Delicate floating butterflies near button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.9, x: [0, 8, 0], y: [0, -7, 0] }}
          transition={{ delay: 1.4, duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
          className="mt-8 flex items-center gap-2 text-xs text-pink-100/75"
        >
          <Butterfly size={22} variant="sky" flapSpeed="0.4s" />
          <span>Soft music begins when you tap</span>
          <Butterfly size={22} variant="gold" flapSpeed="0.34s" />
        </motion.div>
      </div>
    </section>
  );
};
