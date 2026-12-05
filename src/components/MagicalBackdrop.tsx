import React, { useMemo } from "react";
import type { StageNumber } from "../types/journey";
import { Butterfly, FloralCornerCluster } from "./MagicalMotifs";

interface MagicalBackdropProps {
  stage: StageNumber;
}

const STAGE_GRADIENTS: Record<StageNumber, string> = {
  1: "radial-gradient(circle at 22% 18%, rgba(255, 198, 229, 0.55) 0%, transparent 48%), radial-gradient(circle at 82% 24%, rgba(165, 216, 255, 0.45) 0%, transparent 50%), linear-gradient(155deg, #4f2a75 0%, #8651a8 32%, #d982b8 68%, #7fa8e8 100%)",
  2: "radial-gradient(circle at 75% 15%, rgba(253, 230, 138, 0.28) 0%, transparent 45%), radial-gradient(circle at 18% 72%, rgba(244, 114, 182, 0.4) 0%, transparent 52%), linear-gradient(150deg, #5c2b82 0%, #9b59b6 36%, #ec8ec4 70%, #93c5fd 100%)",
  3: "radial-gradient(circle at 50% 20%, rgba(196, 181, 253, 0.45) 0%, transparent 55%), linear-gradient(160deg, #3c1f63 0%, #6d3d99 38%, #b975bf 72%, #7bb5ec 100%)",
  4: "radial-gradient(circle at 15% 15%, rgba(255, 224, 240, 0.55) 0%, transparent 50%), radial-gradient(circle at 88% 82%, rgba(186, 230, 253, 0.45) 0%, transparent 50%), linear-gradient(155deg, #5e387a 0%, #9a69b3 35%, #e3a0c7 70%, #a5c9f5 100%)",
  5: "radial-gradient(circle at 50% 10%, rgba(255, 238, 248, 0.45) 0%, transparent 52%), linear-gradient(175deg, #3e5ca8 0%, #7d7ad1 40%, #d48ec9 76%, #f9b8d8 100%)",
  6: "radial-gradient(circle at 50% 35%, rgba(253, 213, 234, 0.35) 0%, transparent 55%), linear-gradient(160deg, #391b54 0%, #6b357f 40%, #b5659b 76%, #6f8fd6 100%)",
  7: "radial-gradient(circle at 50% 30%, rgba(244, 114, 182, 0.26) 0%, transparent 50%), radial-gradient(circle at 80% 75%, rgba(125, 211, 252, 0.24) 0%, transparent 50%), linear-gradient(165deg, #1f1038 0%, #3d1d66 38%, #6d3580 72%, #36457d 100%)",
  8: "radial-gradient(circle at 50% 36%, rgba(255, 179, 222, 0.42) 0%, transparent 52%), radial-gradient(circle at 18% 20%, rgba(192, 132, 252, 0.4) 0%, transparent 48%), radial-gradient(circle at 84% 25%, rgba(125, 211, 252, 0.38) 0%, transparent 48%), linear-gradient(165deg, #1d0e36 0%, #441c6b 34%, #823785 64%, #3d5699 100%)",
};

export const MagicalBackdrop: React.FC<MagicalBackdropProps> = ({ stage }) => {
  const isCompact =
    typeof window !== "undefined" ? window.innerWidth < 640 : false;

  const stars = useMemo(() => {
    const count = isCompact ? 26 : 48;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${(i * 37.3 + 11) % 98}%`,
      top: `${(i * 53.7 + 7) % 92}%`,
      size: i % 5 === 0 ? 4.5 : i % 2 === 0 ? 3 : 2,
      delay: `${((i * 0.47) % 4.5).toFixed(2)}s`,
      dur: `${(2.4 + (i % 5) * 0.7).toFixed(2)}s`,
      gold: i % 4 === 0,
    }));
  }, [isCompact]);

  const hearts = useMemo(() => {
    const count = isCompact ? 7 : 12;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${(i * 19.7 + 6) % 92}%`,
      size: 11 + (i % 4) * 5,
      delay: `${(i * 1.9) % 14}s`,
      dur: `${12 + (i % 5) * 3.2}s`,
      drift: `${i % 2 === 0 ? 32 : -32}px`,
      opacity: 0.25 + (i % 3) * 0.14,
      color: i % 3 === 0 ? "#ffd1e8" : i % 3 === 1 ? "#e9d5ff" : "#bae6fd",
    }));
  }, [isCompact]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Morphing sky gradient */}
      <div
        className="absolute inset-0 transition-all duration-1000 ease-out"
        style={{ background: STAGE_GRADIENTS[stage] }}
      />

      {/* Soft cinematic volumetric glow beams */}
      <div
        className="absolute -top-28 left-1/2 -translate-x-1/2 w-[125vw] h-[68vh] opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,232,247,0.65) 0%, rgba(196,181,253,0.28) 45%, transparent 72%)",
        }}
      />

      {/* Dreamy drifting pastel clouds */}
      <div className="absolute -top-10 -left-24 w-[62vw] max-w-[680px] h-44 rounded-full bg-pink-200/20 blur-3xl animate-cloud-slow" />
      <div className="absolute top-[18%] -right-24 w-[58vw] max-w-[640px] h-48 rounded-full bg-sky-200/20 blur-3xl animate-cloud-reverse" />
      <div className="absolute bottom-[10%] left-[12%] w-[52vw] max-w-[600px] h-40 rounded-full bg-purple-200/18 blur-3xl animate-cloud-slow" />
      <div className="absolute -bottom-16 right-[8%] w-[60vw] max-w-[680px] h-48 rounded-full bg-pink-300/20 blur-3xl animate-cloud-reverse" />

      {/* Subtle sculpted SVG cloud silhouettes */}
      <svg
        viewBox="0 0 1200 220"
        className="absolute bottom-0 left-0 w-full h-24 sm:h-36 opacity-22 text-pink-100"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0,220 L0,150 Q90,95 190,145 Q290,70 420,130 Q540,55 680,125 Q820,65 960,135 Q1080,85 1200,140 L1200,220 Z"
        />
      </svg>

      {/* Twinkling stars & magical dust particles */}
      {stars.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            backgroundColor: s.gold ? "#fef08a" : "#ffffff",
            boxShadow: s.gold
              ? "0 0 10px rgba(254,240,138,0.9)"
              : "0 0 8px rgba(255,255,255,0.85)",
            animation: `twinkle-star ${s.dur} ease-in-out ${s.delay} infinite`,
          }}
        />
      ))}

      {/* Rising glowing pastel hearts */}
      {stage !== 5 &&
        hearts.map((h) => (
          <svg
            key={h.id}
            viewBox="0 0 24 24"
            className="absolute -bottom-8"
            style={{
              left: h.left,
              width: h.size,
              height: h.size,
              fill: h.color,
              filter: `drop-shadow(0 0 8px ${h.color})`,
              ["--heart-drift" as string]: h.drift,
              ["--heart-opacity" as string]: h.opacity,
              animation: `rise-heart ${h.dur} linear ${h.delay} infinite`,
            }}
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        ))}

      {/* Ambient flying butterflies (kept light during playable Stage 5 game for FPS) */}
      {stage !== 5 && (
        <>
          <div
            className="absolute top-0 left-0 opacity-85"
            style={{
              animation: "butterfly-flight-a 24s ease-in-out -4s infinite",
            }}
          >
            <Butterfly size={isCompact ? 30 : 40} variant="pink" flapSpeed="0.32s" />
          </div>
          <div
            className="absolute top-0 left-0 opacity-80"
            style={{
              animation: "butterfly-flight-b 28s ease-in-out -11s infinite",
            }}
          >
            <Butterfly size={isCompact ? 28 : 36} variant="lavender" flapSpeed="0.38s" />
          </div>
          {!isCompact && (
            <div
              className="absolute top-0 left-0 opacity-75"
              style={{
                animation: "butterfly-flight-a 34s ease-in-out -19s infinite",
                top: "14%",
              }}
            >
              <Butterfly size={32} variant="sky" flapSpeed="0.35s" />
            </div>
          )}
        </>
      )}

      {/* Soft blooming corner flowers */}
      {stage !== 5 && (
        <>
          <FloralCornerCluster side="left" className={stage === 8 ? "opacity-95" : "opacity-65"} />
          <FloralCornerCluster side="right" className={stage === 8 ? "opacity-95" : "opacity-65"} />
        </>
      )}
    </div>
  );
};
