import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cake, Heart, RotateCcw, Sparkles, Utensils } from "lucide-react";
import { Butterfly, ConfettiCanvas, PastelFlower } from "../MagicalMotifs";
import { musicEngine } from "../../utils/audioEngine";

interface Stage8FinaleProps {
  replaySignal?: number;
  initiallyCompleted?: boolean;
  onJourneyCompleted: () => void;
}

const JHASWINI_LETTERS = ["J", "h", "a", "s", "w", "i", "n", "i"];

export const Stage8Finale: React.FC<Stage8FinaleProps> = ({
  replaySignal = 0,
  initiallyCompleted = false,
  onJourneyCompleted,
}) => {
  // "reveal" = cinematic December 7 date reveal -> "poster" = grand cake & Jhaswini movie poster
  const [scene, setScene] = useState<"reveal" | "poster">("reveal");
  const [revealStep, setRevealStep] = useState<number>(0);
  const [jhaswiniCount, setJhaswiniCount] = useState<number>(0);
  const [candlesLit, setCandlesLit] = useState<boolean>(true);
  const [cutting, setCutting] = useState<boolean>(false);
  const [cakeCut, setCakeCut] = useState<boolean>(false);
  const [showClosingCard, setShowClosingCard] = useState<boolean>(false);
  const [confettiBurst, setConfettiBurst] = useState<number>(1);
  const [runId, setRunId] = useState<number>(0);

  // Subtle 3D parallax tilt for depth on desktop pointer move
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const startSequence = () => {
    setScene("reveal");
    setRevealStep(0);
    setJhaswiniCount(0);
    setCandlesLit(true);
    setCutting(false);
    setCakeCut(false);
    setShowClosingCard(false);
    setConfettiBurst((k) => k + 1);
    setRunId((r) => r + 1);
  };

  // Handle replay trigger from Owner Dashboard
  useEffect(() => {
    if (replaySignal > 0) {
      startSequence();
    }
  }, [replaySignal]);

  // Choreographed Date Reveal timeline
  useEffect(() => {
    if (scene !== "reveal") return;
    const t1 = window.setTimeout(() => setRevealStep(1), 500); // DECEMBER 7 ❤️ glows in
    const t2 = window.setTimeout(() => setRevealStep(2), 2100); // Quote 1
    const t3 = window.setTimeout(() => setRevealStep(3), 4300); // Quote 2 + button
    const t4 = window.setTimeout(() => {
      musicEngine.playChime("celebrate");
      setScene("poster");
      setConfettiBurst((k) => k + 1);
    }, 8600);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [scene, runId]);

  // Choreographed letter-by-letter butterfly & starlight reveal of "Jhaswini" behind the cake
  useEffect(() => {
    if (scene !== "poster") return;
    setJhaswiniCount(0);
    const timers: number[] = [];
    JHASWINI_LETTERS.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setJhaswiniCount(idx + 1);
      }, 650 + idx * 260);
      timers.push(id);
    });
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [scene, runId]);

  // Mark completed once user reaches grand poster if initiallyCompleted or when cake is cut
  useEffect(() => {
    if (initiallyCompleted && scene === "poster") {
      // Keep poster visible; user can view closing card anytime
    }
  }, [initiallyCompleted, scene]);

  const handleCutCake = () => {
    if (cutting || cakeCut) return;
    setCutting(true);
    setCandlesLit(false); // Blow out candles with a wish!
    musicEngine.playChime("sparkle");

    window.setTimeout(() => {
      setCakeCut(true);
      setCutting(false);
      setConfettiBurst((k) => k + 1);
      musicEngine.playChime("celebrate");
      onJourneyCompleted();
    }, 1050);

    window.setTimeout(() => {
      setShowClosingCard(true);
    }, 2800);
  };

  // Sparkling star points around Jhaswini
  const trailStars = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        id: i,
        left: `${6 + i * 5.9}%`,
        top: `${32 + Math.sin(i * 0.9) * 28}%`,
        delay: `${(i * 0.14).toFixed(2)}s`,
        size: i % 3 === 0 ? 7 : 4,
      })),
    []
  );

  return (
    <section
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-between px-3 sm:px-6 pt-12 sm:pt-14 pb-10 text-center overflow-hidden"
      onMouseMove={(e) => {
        if (window.innerWidth < 768) return;
        const nx = (e.clientX / window.innerWidth - 0.5) * 14;
        const ny = (e.clientY / window.innerHeight - 0.5) * 10;
        setTilt({ x: nx, y: ny });
      }}
    >
      {/* Continuous celebratory pastel confetti */}
      <ConfettiCanvas
        active={scene === "poster" || revealStep >= 3}
        continuous={scene === "poster"}
        burstKey={confettiBurst}
      />

      {/* ==================== CELESTIAL AURORA & 3D LIGHT RAYS ==================== */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[135vw] h-[135vw] max-w-[1150px] max-h-[1150px] opacity-28 animate-aura-spin"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, rgba(255,204,234,0.32) 22deg, transparent 52deg, rgba(196,181,253,0.28) 95deg, transparent 130deg, rgba(125,211,252,0.3) 180deg, transparent 220deg, rgba(253,230,138,0.28) 275deg, transparent 320deg)",
          }}
        />
        <div
          className="absolute top-[42%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-[780px] h-[55vh] rounded-full blur-3xl opacity-55"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255,190,228,0.6) 0%, rgba(167,139,250,0.38) 45%, rgba(125,211,252,0.18) 70%, transparent 100%)",
          }}
        />
      </div>

      {/* ==================== ALWAYS-VISIBLE GIANT GLOWING DECEMBER 7 ❤️ BACKGROUND ==================== */}
      {scene === "poster" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="pointer-events-none fixed inset-0 z-[5] flex flex-col items-center justify-center select-none px-2"
          style={{
            transform: `translate3d(${-tilt.x * 0.6}px, ${-tilt.y * 0.6}px, 0)`,
            transition: "transform 0.25s ease-out",
          }}
          aria-hidden="true"
        >
          <div className="flex flex-col items-center -mt-14 sm:-mt-24">
            <span
              className="font-display font-bold uppercase tracking-[0.14em] text-[15.5vw] sm:text-[13vw] md:text-[11.5vw] lg:text-[9.8rem] leading-[0.9] text-pink-100/38 text-glow-dec7"
              style={{
                WebkitTextStroke: "1px rgba(255, 240, 248, 0.36)",
              }}
            >
              DECEMBER
            </span>
            <div className="flex items-center justify-center gap-2 sm:gap-4 -mt-2 sm:-mt-5">
              <span
                className="font-display font-bold text-[28vw] sm:text-[22vw] md:text-[18vw] lg:text-[14.5rem] leading-[0.85] text-amber-50/42 text-glow-dec7"
                style={{
                  WebkitTextStroke: "1px rgba(254, 240, 138, 0.42)",
                }}
              >
                7
              </span>
              <span className="text-[11vw] sm:text-[8vw] lg:text-[5.5rem] opacity-60 drop-shadow-[0_0_30px_rgba(244,114,182,0.95)] animate-pulse">
                ❤️
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {/* ==================== SCENE 1: CINEMATIC DATE REVEAL ==================== */}
      <AnimatePresence mode="wait">
        {scene === "reveal" ? (
          <motion.div
            key="date-reveal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06 }}
            transition={{ duration: 0.9 }}
            className="relative z-20 flex-1 w-full max-w-4xl mx-auto flex flex-col items-center justify-center py-8"
          >
            {/* Orbiting butterflies around DECEMBER 7 */}
            <motion.div
              animate={{
                x: [-10, 14, -6],
                y: [0, -16, 4],
                rotate: [-12, 8, -10],
              }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="mb-3 flex items-center gap-6 sm:gap-12"
            >
              <Butterfly size={44} variant="pink" flapSpeed="0.3s" />
              <PastelFlower size={56} tint="cream" className="animate-petal-sway" />
              <Butterfly size={46} variant="lavender" flapSpeed="0.34s" />
            </motion.div>

            {/* Slowly glowing DECEMBER 7 ❤️ */}
            <motion.div
              initial={{ opacity: 0, scale: 0.78, filter: "blur(10px)" }}
              animate={
                revealStep >= 1
                  ? { opacity: 1, scale: 1, filter: "blur(0px)" }
                  : { opacity: 0, scale: 0.78, filter: "blur(10px)" }
              }
              transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <div className="pointer-events-none absolute -top-6 -left-8 sm:-left-14 animate-float-gentle">
                <Butterfly size={36} variant="gold" flapSpeed="0.28s" />
              </div>
              <div
                className="pointer-events-none absolute -bottom-5 -right-8 sm:-right-14 animate-float-gentle"
                style={{ animationDelay: "1.1s" }}
              >
                <Butterfly size={38} variant="sky" flapSpeed="0.32s" />
              </div>

              <h1 className="font-display font-bold tracking-[0.08em] text-5xl sm:text-7xl md:text-8xl lg:text-[6.6rem] text-transparent bg-clip-text bg-gradient-to-r from-pink-100 via-white to-amber-100 text-glow-dec7 leading-tight">
                DECEMBER 7 <span className="text-white inline-block animate-heart-glow">❤️</span>
              </h1>
            </motion.div>

            {/* Exact Message 1 */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={revealStep >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 1.05, ease: "easeOut" }}
              className="mt-7 sm:mt-9 max-w-2xl font-display italic text-xl sm:text-3xl md:text-[2.1rem] text-pink-50 text-glow-soft leading-relaxed px-2"
            >
              December 7 isn&apos;t just another date... It&apos;s the day someone truly
              special came into this world. 🦋
            </motion.p>

            {/* Exact Message 2 */}
            <motion.p
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={
                revealStep >= 3
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 18, scale: 0.96 }
              }
              transition={{ duration: 0.95 }}
              className="mt-5 sm:mt-6 inline-block rounded-full bg-white/14 backdrop-blur-md border border-pink-200/40 px-5 sm:px-8 py-2.5 text-sm sm:text-lg md:text-xl font-bold text-amber-100 text-glow-gold"
            >
              Finally, the day we&apos;ve been waiting for... DECEMBER 7! ❤️
            </motion.p>

            {/* Immediate button to step into the cake poster (also auto-advances gently) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: revealStep >= 2 ? 1 : 0 }}
              transition={{ duration: 0.6 }}
              className="mt-8"
            >
              <button
                type="button"
                onClick={() => {
                  musicEngine.playChime("celebrate");
                  setScene("poster");
                  setConfettiBurst((k) => k + 1);
                }}
                className="btn-magic inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm sm:text-base font-bold text-white border border-white/55"
              >
                <Cake className="w-5 h-5" />
                <span>Bring Out the Birthday Cake 🎂</span>
              </button>
            </motion.div>
          </motion.div>
        ) : (
          /* ==================== SCENE 2: FINAL MOVIE-POSTER CELEBRATION ==================== */
          <motion.div
            key="grand-poster"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
            className="relative z-20 flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-between gap-2 sm:gap-4"
          >
            {/* TOP: Exact Happy Birthday Spect Suu ❤️ */}
            <motion.header
              initial={{ opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center pt-1 sm:pt-2"
            >
              <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1 text-[11px] sm:text-xs font-bold uppercase tracking-[0.26em] text-amber-100 border border-white/30 backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                DECEMBER 7 ❤️
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              </span>
              <h1 className="font-display text-3xl sm:text-5xl md:text-6xl lg:text-[4.3rem] font-bold text-white text-glow-strong leading-[1.08]">
                Happy Birthday Spect Suu{" "}
                <span className="inline-block animate-heart-glow">❤️</span>
              </h1>
            </motion.header>

            {/* MIDDLE STAGE: BEHIND THE CAKE (Jhaswini butterfly light reveal) + CENTER (3D Cake with Jashi) */}
            <div className="relative w-full flex flex-col items-center justify-center my-1 sm:my-2">
              {/* BEHIND THE CAKE: Magical Butterflies, Light Trails & Sparkling Reveal of "Jhaswini" */}
              <div
                className="relative z-10 w-full max-w-3xl flex flex-col items-center justify-center -mb-8 sm:-mb-12 pt-2 sm:pt-4 select-none"
                style={{
                  transform: `translate3d(${tilt.x * 0.35}px, ${tilt.y * 0.25}px, 0)`,
                  transition: "transform 0.25s ease-out",
                }}
              >
                {/* Luminous glowing light trail ribbon behind Jhaswini */}
                <svg
                  viewBox="0 0 800 170"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="jhaswiniTrail" x1="0%" y1="50%" x2="100%" y2="50%">
                      <stop offset="0%" stopColor="rgba(255,182,217,0)" />
                      <stop offset="22%" stopColor="rgba(254,240,138,0.85)" />
                      <stop offset="50%" stopColor="rgba(249,168,212,0.95)" />
                      <stop offset="78%" stopColor="rgba(196,181,253,0.9)" />
                      <stop offset="100%" stopColor="rgba(125,211,252,0)" />
                    </linearGradient>
                  </defs>
                  <motion.path
                    d="M35,112 C155,28 280,145 410,74 C535,12 655,130 765,64"
                    fill="none"
                    stroke="url(#jhaswiniTrail)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.9 }}
                    transition={{ duration: 2.5, delay: 0.4, ease: "easeInOut" }}
                    style={{ filter: "drop-shadow(0 0 12px rgba(254,240,138,0.95))" }}
                  />
                  <motion.path
                    d="M60,82 C200,152 330,24 470,96 C600,154 685,48 750,88"
                    fill="none"
                    stroke="url(#jhaswiniTrail)"
                    strokeWidth="2"
                    strokeDasharray="6 10"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.65 }}
                    transition={{ duration: 2.8, delay: 0.65, ease: "easeInOut" }}
                  />
                </svg>

                {/* Sparkling dust stars around Jhaswini */}
                <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                  {trailStars.map((st) => (
                    <span
                      key={st.id}
                      className="absolute rounded-full bg-amber-100"
                      style={{
                        left: st.left,
                        top: st.top,
                        width: st.size,
                        height: st.size,
                        boxShadow: "0 0 12px #fef08a, 0 0 22px #f472b6",
                        animation: `twinkle-star 2.1s ease-in-out ${st.delay} infinite`,
                      }}
                    />
                  ))}
                </div>

                {/* Leading magical butterfly sweeping across as Jhaswini reveals */}
                <motion.div
                  initial={{ x: "-42vw", y: 12, opacity: 0 }}
                  animate={{
                    x: ["-34vw", "-12vw", "10vw", "34vw", "28vw"],
                    y: [16, -24, 10, -20, -12],
                    opacity: [0, 1, 1, 1, 0.95],
                  }}
                  transition={{ duration: 3.1, delay: 0.35, ease: "easeInOut" }}
                  className="pointer-events-none absolute top-0 left-1/2 z-20"
                >
                  <Butterfly size={44} variant="gold" flapSpeed="0.22s" />
                </motion.div>

                {/* Companion pastel butterflies framing Jhaswini continuously */}
                <motion.div
                  animate={{ y: [-6, 8, -6], rotate: [-14, -4, -14] }}
                  transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                  className="pointer-events-none absolute left-[4%] sm:left-[12%] top-2 z-20"
                >
                  <Butterfly size={38} variant="pink" flapSpeed="0.3s" />
                </motion.div>
                <motion.div
                  animate={{ y: [7, -7, 7], rotate: [12, 2, 12] }}
                  transition={{ duration: 4.1, repeat: Infinity, ease: "easeInOut" }}
                  className="pointer-events-none absolute right-[4%] sm:right-[12%] top-3 z-20"
                >
                  <Butterfly size={38} variant="lavender" flapSpeed="0.33s" />
                </motion.div>
                <motion.div
                  animate={{ y: [-5, 7, -5], x: [-4, 4, -4] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                  className="pointer-events-none absolute left-[24%] -top-4 hidden sm:block z-20"
                >
                  <Butterfly size={28} variant="sky" flapSpeed="0.29s" />
                </motion.div>

                {/* EXACT NAME: "Jhaswini" gradually revealed behind the cake */}
                <div
                  className="relative z-10 flex items-center justify-center px-4 py-2"
                  aria-label="Jhaswini"
                >
                  {JHASWINI_LETTERS.map((letter, idx) => {
                    const visible = idx < jhaswiniCount;
                    return (
                      <motion.span
                        key={`${letter}-${idx}`}
                        initial={{ opacity: 0, y: 18, scale: 0.65, filter: "blur(8px)" }}
                        animate={
                          visible
                            ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
                            : { opacity: 0, y: 18, scale: 0.65, filter: "blur(8px)" }
                        }
                        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                        className="font-script text-[3.8rem] sm:text-[5.8rem] md:text-[7rem] leading-none text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-100 to-pink-200 px-[1px] sm:px-[2px]"
                        style={{
                          filter:
                            "drop-shadow(0 0 14px rgba(254,240,138,0.85)) drop-shadow(0 0 32px rgba(244,114,182,0.75))",
                        }}
                      >
                        {letter}
                      </motion.span>
                    );
                  })}
                </div>
              </div>

              {/* CENTER: EXTRAORDINARY ANIMATED 3D BIRTHDAY CAKE WITH "Jashi" WRITTEN ON IT */}
              <motion.div
                initial={{ opacity: 0, y: 55, scale: 0.84 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  delay: 0.3,
                  duration: 1.05,
                  type: "spring",
                  stiffness: 110,
                  damping: 16,
                }}
                className="relative z-20 w-[310px] sm:w-[390px] md:w-[425px] flex items-center justify-center"
                style={{
                  transform: `perspective(900px) rotateY(${tilt.x * 0.35}deg) rotateX(${
                    -tilt.y * 0.25
                  }deg)`,
                  transition: "transform 0.25s ease-out",
                }}
              >
                {/* Warm spotlight beneath cake */}
                <div
                  className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-[90%] h-14 rounded-full blur-2xl opacity-75"
                  style={{
                    background:
                      "radial-gradient(ellipse, rgba(254,240,138,0.6) 0%, rgba(244,114,182,0.5) 55%, transparent 100%)",
                  }}
                />

                {/* Animated Golden Cake Knife during cut celebration */}
                <AnimatePresence>
                  {cutting && (
                    <motion.svg
                      key="knife"
                      viewBox="0 0 180 60"
                      initial={{ x: 95, y: -95, rotate: -28, opacity: 0 }}
                      animate={{
                        x: [95, 22, 16],
                        y: [-95, -24, 18],
                        rotate: [-28, -14, -4],
                        opacity: [0, 1, 1],
                      }}
                      exit={{ x: 110, y: -70, opacity: 0 }}
                      transition={{ duration: 0.95, ease: "easeInOut" }}
                      className="pointer-events-none absolute right-2 top-[44%] z-30 w-36 sm:w-44 drop-shadow-[0_0_14px_rgba(254,240,138,0.95)]"
                    >
                      <path
                        d="M8,32 L115,20 L118,34 L22,40 C12,40 8,36 8,32 Z"
                        fill="#fff8e1"
                        stroke="#fde68a"
                        strokeWidth="1.5"
                      />
                      <rect x="115" y="19" width="52" height="15" rx="7" fill="#db2777" stroke="#fde68a" strokeWidth="2" />
                    </motion.svg>
                  )}
                </AnimatePresence>

                {/* Detailed Multi-Layer 3D Pastel Pink & Lavender Birthday Cake SVG */}
                <svg
                  viewBox="0 0 420 345"
                  className="w-full h-auto overflow-visible drop-shadow-[0_24px_45px_rgba(24,8,48,0.55)]"
                  role="img"
                  aria-label="Animated 3D birthday cake with the name Jashi written on it"
                >
                  <defs>
                    <linearGradient id="standGold" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#d97706" />
                      <stop offset="28%" stopColor="#fef08a" />
                      <stop offset="52%" stopColor="#f59e0b" />
                      <stop offset="78%" stopColor="#fef9c3" />
                      <stop offset="100%" stopColor="#b45309" />
                    </linearGradient>
                    <linearGradient id="tierBottom" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#ec4899" />
                      <stop offset="28%" stopColor="#ffb8dc" />
                      <stop offset="55%" stopColor="#fbcfe8" />
                      <stop offset="82%" stopColor="#f472b6" />
                      <stop offset="100%" stopColor="#be185d" />
                    </linearGradient>
                    <linearGradient id="tierMid" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="30%" stopColor="#ddd6fe" />
                      <stop offset="58%" stopColor="#ede9fe" />
                      <stop offset="85%" stopColor="#c4b5fd" />
                      <stop offset="100%" stopColor="#6d28d9" />
                    </linearGradient>
                    <linearGradient id="tierTop" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#f472b6" />
                      <stop offset="32%" stopColor="#ffe4f2" />
                      <stop offset="65%" stopColor="#fff5fa" />
                      <stop offset="100%" stopColor="#db2777" />
                    </linearGradient>
                    <linearGradient id="dripCream" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="100%" stopColor="#ffe8f3" />
                    </linearGradient>
                    <linearGradient id="plaqueGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#fffdf9" />
                      <stop offset="100%" stopColor="#ffeef6" />
                    </linearGradient>
                    <radialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(254,240,138,0.9)" />
                      <stop offset="55%" stopColor="rgba(251,146,60,0.28)" />
                      <stop offset="100%" stopColor="rgba(251,146,60,0)" />
                    </radialGradient>
                  </defs>

                  {/* ---- GOLDEN PEDESTAL CAKE STAND ---- */}
                  <ellipse cx="210" cy="322" rx="88" ry="13" fill="url(#standGold)" />
                  <path d="M188,286 L232,286 L242,320 L178,320 Z" fill="url(#standGold)" />
                  <ellipse cx="210" cy="285" rx="164" ry="24" fill="url(#standGold)" />
                  <ellipse cx="210" cy="281" rx="156" ry="20" fill="#fffaf0" opacity="0.95" />

                  {/* ---- TIER 1 (BOTTOM — Pastel Pink, grand plaque base) ---- */}
                  <path
                    d="M72,208 L72,272 A138,20 0 0,0 348,272 L348,208 Z"
                    fill="url(#tierBottom)"
                  />
                  {/* Glossy frosting drips on bottom tier */}
                  <path
                    d="M72,208 Q84,234 96,216 Q109,244 124,218 Q140,236 155,216 Q172,242 190,218 Q210,234 230,218 Q248,244 265,218 Q282,238 298,216 Q314,240 328,218 Q339,232 348,208 Z"
                    fill="url(#dripCream)"
                    opacity="0.94"
                  />
                  <ellipse cx="210" cy="208" rx="138" ry="20" fill="#ffeaf5" />

                  {/* Piped buttercream pearls along bottom rim */}
                  {Array.from({ length: 19 }, (_, i) => {
                    const angle = Math.PI * (0.04 + (i / 18) * 0.92);
                    const px = 210 + Math.cos(angle) * 136;
                    const py = 272 + Math.sin(angle) * 19;
                    return (
                      <circle
                        key={`p1-${i}`}
                        cx={px}
                        cy={py}
                        r="5.5"
                        fill="#fff9fc"
                        stroke="#fbcfe8"
                        strokeWidth="0.9"
                      />
                    );
                  })}

                  {/* Decorative tiny hearts on bottom tier sides */}
                  {[102, 126, 294, 318].map((hx, i) => (
                    <path
                      key={`bh-${i}`}
                      d={`M${hx},${252 + (i % 2) * 3} c-4,-3 -8,1 -4,5 l4,4 l4,-4 c4,-4 0,-8 -4,-5 z`}
                      fill="#fff7fb"
                      opacity="0.9"
                    />
                  ))}

                  {/* ---- TIER 2 (MIDDLE — Dreamy Lavender) ---- */}
                  <path
                    d="M110,144 L110,202 A100,15 0 0,0 310,202 L310,144 Z"
                    fill="url(#tierMid)"
                  />
                  <path
                    d="M110,144 Q122,167 134,152 Q148,176 164,153 Q180,168 196,152 Q212,172 228,153 Q246,174 264,153 Q278,169 292,152 Q302,165 310,144 Z"
                    fill="#fff0f8"
                    opacity="0.94"
                  />
                  <ellipse cx="210" cy="144" rx="100" ry="15" fill="#f5edff" />

                  {/* Middle tier garland dots */}
                  {Array.from({ length: 15 }, (_, i) => {
                    const angle = Math.PI * (0.05 + (i / 14) * 0.9);
                    const px = 210 + Math.cos(angle) * 99;
                    const py = 202 + Math.sin(angle) * 14;
                    return (
                      <circle
                        key={`p2-${i}`}
                        cx={px}
                        cy={py}
                        r="4.6"
                        fill={i % 2 === 0 ? "#fef08a" : "#ffffff"}
                      />
                    );
                  })}

                  {/* ---- TIER 3 (TOP — Blush Pearl Pink) ---- */}
                  <path
                    d="M148,92 L148,139 A62,11 0 0,0 272,139 L272,92 Z"
                    fill="url(#tierTop)"
                  />
                  <path
                    d="M148,92 Q159,112 170,99 Q184,117 198,100 Q210,115 224,100 Q239,118 252,100 Q263,112 272,92 Z"
                    fill="#ffffff"
                    opacity="0.95"
                  />
                  <ellipse cx="210" cy="92" rx="62" ry="11" fill="#fff8fc" />

                  {/* Sugar Rose Blossoms adorning the tiers */}
                  {[
                    { cx: 122, cy: 204, r: 9, c: "#f472b6" },
                    { cx: 298, cy: 204, r: 9, c: "#f472b6" },
                    { cx: 146, cy: 141, r: 7.5, c: "#c084fc" },
                    { cx: 274, cy: 141, r: 7.5, c: "#c084fc" },
                    { cx: 210, cy: 146, r: 7.5, c: "#f9a8d4" },
                  ].map((rose, i) => (
                    <g key={`rose-${i}`}>
                      <circle cx={rose.cx} cy={rose.cy} r={rose.r} fill={rose.c} />
                      <circle
                        cx={rose.cx - 1.5}
                        cy={rose.cy - 1.5}
                        r={rose.r * 0.55}
                        fill="#ffe4f2"
                        opacity="0.85"
                      />
                      <circle cx={rose.cx} cy={rose.cy} r={rose.r * 0.25} fill="#fde68a" />
                    </g>
                  ))}

                  {/* ---- ORNATE READABLE NAME PLAQUE: EXACTLY "Jashi" ---- */}
                  <g transform="translate(210, 248)">
                    <rect
                      x="-64"
                      y="-23"
                      width="128"
                      height="46"
                      rx="23"
                      fill="url(#plaqueGrad)"
                      stroke="#f59e0b"
                      strokeWidth="2.4"
                      style={{ filter: "drop-shadow(0 4px 10px rgba(131,24,67,0.35))" }}
                    />
                    <rect
                      x="-58"
                      y="-17.5"
                      width="116"
                      height="35"
                      rx="17.5"
                      fill="none"
                      stroke="#f9a8d4"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="0"
                      y="10"
                      textAnchor="middle"
                      fontFamily="'Great Vibes', cursive"
                      fontSize="36"
                      fontWeight="700"
                      fill="#7e1d5f"
                      style={{ letterSpacing: "0.02em" }}
                    >
                      Jashi
                    </text>
                  </g>

                  {/* ---- CELEBRATION CUT SLICE (Slides out gently after cutting!) ---- */}
                  {cakeCut && (
                    <motion.g
                      initial={{ x: 0, y: 0, opacity: 0 }}
                      animate={{ x: 52, y: 26, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 120, damping: 14 }}
                    >
                      <polygon
                        points="300,235 348,252 348,284 300,268"
                        fill="#fff1f7"
                        stroke="#f9a8d4"
                        strokeWidth="1.5"
                      />
                      <line x1="300" y1="247" x2="348" y2="264" stroke="#f472b6" strokeWidth="4" />
                      <line x1="300" y1="258" x2="348" y2="275" stroke="#c084fc" strokeWidth="3.5" />
                      <polygon points="300,235 326,225 348,252" fill="#ffe4f2" />
                      <circle cx="328" cy="236" r="5" fill="#ec4899" />
                    </motion.g>
                  )}

                  {/* ---- FIVE GLOWING BIRTHDAY CANDLES WITH ANIMATED FLAMES ---- */}
                  {[
                    { x: 170, y: 54, h: 38, color: "#f9a8d4", stripe: "#ffffff" },
                    { x: 190, y: 46, h: 46, color: "#c4b5fd", stripe: "#fef08a" },
                    { x: 210, y: 40, h: 52, color: "#fde68a", stripe: "#f472b6" },
                    { x: 230, y: 46, h: 46, color: "#93c5fd", stripe: "#ffffff" },
                    { x: 250, y: 54, h: 38, color: "#f472b6", stripe: "#fef08a" },
                  ].map((c, idx) => (
                    <g key={`candle-${idx}`}>
                      {/* Candle wax body */}
                      <rect
                        x={c.x - 4.5}
                        y={c.y}
                        width="9"
                        height={c.h}
                        rx="3"
                        fill={c.color}
                        stroke="rgba(255,255,255,0.75)"
                        strokeWidth="0.8"
                      />
                      <line
                        x1={c.x - 4}
                        y1={c.y + 10}
                        x2={c.x + 4}
                        y2={c.y + 15}
                        stroke={c.stripe}
                        strokeWidth="2"
                        opacity="0.7"
                      />
                      <line
                        x1={c.x - 4}
                        y1={c.y + 22}
                        x2={c.x + 4}
                        y2={c.y + 27}
                        stroke={c.stripe}
                        strokeWidth="2"
                        opacity="0.7"
                      />
                      {/* Wick */}
                      <line
                        x1={c.x}
                        y1={c.y}
                        x2={c.x}
                        y2={c.y - 5}
                        stroke="#4c1d95"
                        strokeWidth="1.5"
                      />

                      {candlesLit ? (
                        /* Animated glowing flame */
                        <g>
                          <circle cx={c.x} cy={c.y - 14} r="22" fill="url(#flameGlow)" />
                          <g
                            className="animate-candle-flame"
                            style={{ animationDelay: `${idx * 0.11}s` }}
                          >
                            <path
                              d={`M${c.x},${c.y - 26} C${c.x + 7},${c.y - 16} ${c.x + 6},${
                                c.y - 6
                              } ${c.x},${c.y - 5} C${c.x - 6},${c.y - 6} ${c.x - 7},${
                                c.y - 16
                              } ${c.x},${c.y - 26} Z`}
                              fill="#fb923c"
                            />
                            <path
                              d={`M${c.x},${c.y - 22} C${c.x + 4.2},${c.y - 14} ${c.x + 3.5},${
                                c.y - 7
                              } ${c.x},${c.y - 6} C${c.x - 3.5},${c.y - 7} ${c.x - 4.2},${
                                c.y - 14
                              } ${c.x},${c.y - 22} Z`}
                              fill="#fef08a"
                            />
                            <ellipse cx={c.x} cy={c.y - 10} rx="1.6" ry="3" fill="#ffffff" />
                          </g>
                        </g>
                      ) : (
                        /* Soft wish smoke wisp after blowing candles out */
                        <motion.path
                          d={`M${c.x},${c.y - 6} Q${c.x + 5},${c.y - 18} ${c.x - 3},${
                            c.y - 30
                          } Q${c.x + 4},${c.y - 40} ${c.x},${c.y - 50}`}
                          fill="none"
                          stroke="rgba(255,245,252,0.7)"
                          strokeWidth="2"
                          strokeLinecap="round"
                          initial={{ pathLength: 0, opacity: 0.9 }}
                          animate={{ pathLength: 1, opacity: 0 }}
                          transition={{ duration: 1.8, ease: "easeOut" }}
                        />
                      )}
                    </g>
                  ))}
                </svg>

                {/* Foreground small flowers framing the pedestal */}
                <div className="pointer-events-none absolute -bottom-2 left-2 sm:left-4 animate-petal-sway">
                  <PastelFlower size={46} tint="pink" />
                </div>
                <div
                  className="pointer-events-none absolute -bottom-2 right-2 sm:right-4 animate-petal-sway"
                  style={{ animationDelay: "1.4s" }}
                >
                  <PastelFlower size={46} tint="lavender" />
                </div>
              </motion.div>
            </div>

            {/* BOTTOM ACTION BAR: Cut the Cake / Celebrate / Replay */}
            <motion.footer
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1, duration: 0.8 }}
              className="relative z-30 flex flex-col items-center gap-3 pb-2"
            >
              <div className="flex flex-wrap items-center justify-center gap-3">
                {!cakeCut ? (
                  <button
                    type="button"
                    onClick={handleCutCake}
                    disabled={cutting}
                    className="btn-magic inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 text-sm sm:text-base font-bold text-white border border-white/60 shadow-[0_0_38px_rgba(244,114,182,0.65)] disabled:opacity-75"
                  >
                    <Utensils className="w-4 h-4" />
                    <span>
                      {cutting
                        ? "Making Your Wish & Cutting... ✨"
                        : "Make a Wish & Cut the Cake 🎂❤️"}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowClosingCard(true)}
                    className="btn-magic inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm sm:text-base font-bold text-white border border-white/55"
                  >
                    <Heart className="w-4 h-4 fill-white" />
                    <span>Read Final Thank-You Note ❤️</span>
                  </button>
                )}

                {initiallyCompleted && !cakeCut && (
                  <button
                    type="button"
                    onClick={() => setShowClosingCard(true)}
                    className="glass-dream hover:bg-white/25 inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-xs sm:text-sm font-bold text-pink-100 border border-pink-200/40 transition-colors"
                  >
                    <Heart className="w-4 h-4 fill-pink-300 text-pink-200" />
                    <span>Final Note</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    musicEngine.playChime("sparkle");
                    startSequence();
                  }}
                  className="glass-dream hover:bg-white/25 inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-xs sm:text-sm font-bold text-white border border-white/35 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Replay Celebration</span>
                </button>
              </div>

              {cakeCut && (
                <motion.p
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="font-display italic text-lg sm:text-xl text-amber-100 text-glow-gold"
                >
                  Make your sweetest wish! Happy Birthday Spect Suu ❤️🎂🦋
                </motion.p>
              )}
            </motion.footer>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== EXACT GUEST CLOSING MESSAGE MODAL (PART OF STAGE 8 — NO 9TH STAGE) ==================== */}
      <AnimatePresence>
        {showClosingCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[65] flex items-center justify-center bg-[#180a2e]/72 backdrop-blur-md p-4"
            onClick={() => setShowClosingCard(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 16 }}
              transition={{ type: "spring", stiffness: 170, damping: 18 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg glass-dark-dream rounded-3xl p-7 sm:p-10 text-center border border-pink-200/55 shadow-[0_0_80px_rgba(244,114,182,0.5)]"
            >
              <div className="mb-4 flex items-center justify-center gap-3">
                <Butterfly size={36} variant="pink" flapSpeed="0.32s" className="-rotate-12" />
                <Heart className="w-9 h-9 text-pink-300 fill-pink-400 animate-heart-glow" />
                <Butterfly size={36} variant="lavender" flapSpeed="0.36s" className="rotate-12" />
              </div>

              <p className="text-xs font-bold uppercase tracking-[0.26em] text-amber-200 mb-3">
                DECEMBER 7 ❤️
              </p>

              {/* EXACT REQUIRED CLOSING MESSAGE */}
              <div className="font-display text-xl sm:text-2xl md:text-[1.68rem] leading-[1.65] text-white text-glow-soft space-y-2">
                <p>This little world was created just for you. ❤️</p>
                <p>Thank you for being a part of this beautiful journey.</p>
                <p>Some surprises happen only once, but their memories stay forever. 🦋</p>
              </div>

              <p className="mt-5 font-script text-3xl sm:text-4xl text-pink-200">
                Happy Birthday Spect Suu ❤️
              </p>

              <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowClosingCard(false)}
                  className="btn-magic w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white border border-white/55"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Keep Viewing Celebration</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    musicEngine.playChime("sparkle");
                    startSequence();
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-5 py-3 text-sm font-bold text-white border border-white/30"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Replay Finale</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
