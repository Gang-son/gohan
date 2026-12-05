import React, { useEffect, useRef } from "react";

interface ButterflyProps {
  size?: number;
  variant?: "pink" | "lavender" | "sky" | "gold";
  flapSpeed?: string;
  className?: string;
  style?: React.CSSProperties;
}

const BUTTERFLY_PALETTES = {
  pink: { a: "#ffb8dc", b: "#f472b6", c: "#fde68a", body: "#4c1d95" },
  lavender: { a: "#e9d5ff", b: "#a78bfa", c: "#f9a8d4", body: "#3b0764" },
  sky: { a: "#bae6fd", b: "#60a5fa", c: "#e9d5ff", body: "#1e3a8a" },
  gold: { a: "#fef08a", b: "#f9a8d4", c: "#ffffff", body: "#6b21a8" },
};

export const Butterfly: React.FC<ButterflyProps> = ({
  size = 44,
  variant = "pink",
  flapSpeed = "0.34s",
  className = "",
  style,
}) => {
  const palette = BUTTERFLY_PALETTES[variant];
  const uid = React.useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`pointer-events-none select-none overflow-visible ${className}`}
      style={{
        filter: `drop-shadow(0 0 10px ${palette.b}aa)`,
        ["--flap-speed" as string]: flapSpeed,
        ...style,
      }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`bf-${uid}`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="38%" stopColor={palette.a} stopOpacity="0.95" />
          <stop offset="82%" stopColor={palette.b} stopOpacity="0.92" />
          <stop offset="100%" stopColor={palette.c} stopOpacity="0.85" />
        </radialGradient>
      </defs>

      {/* Left wings */}
      <g className="wing-left">
        <path
          d="M49 48 C34 15, 6 12, 9 37 C11 52, 31 54, 48 52 Z"
          fill={`url(#bf-${uid})`}
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="1.2"
        />
        <path
          d="M49 52 C32 54, 15 67, 24 81 C32 92, 46 76, 49 56 Z"
          fill={`url(#bf-${uid})`}
          opacity="0.92"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1"
        />
        <circle cx="25" cy="34" r="3.5" fill="#ffffff" opacity="0.7" />
        <circle cx="31" cy="68" r="2.2" fill="#ffffff" opacity="0.6" />
      </g>

      {/* Right wings */}
      <g className="wing-right">
        <path
          d="M51 48 C66 15, 94 12, 91 37 C89 52, 69 54, 52 52 Z"
          fill={`url(#bf-${uid})`}
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="1.2"
        />
        <path
          d="M51 52 C68 54, 85 67, 76 81 C68 92, 54 76, 51 56 Z"
          fill={`url(#bf-${uid})`}
          opacity="0.92"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1"
        />
        <circle cx="75" cy="34" r="3.5" fill="#ffffff" opacity="0.7" />
        <circle cx="69" cy="68" r="2.2" fill="#ffffff" opacity="0.6" />
      </g>

      {/* Body & antennae */}
      <ellipse cx="50" cy="54" rx="2.6" ry="15" fill={palette.body} opacity="0.88" />
      <circle cx="50" cy="38" r="3" fill={palette.body} />
      <path
        d="M49 36 C45 27, 40 24, 38 25 M51 36 C55 27, 60 24, 62 25"
        stroke="rgba(255,255,255,0.8)"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
};

interface FlowerProps {
  size?: number;
  tint?: "pink" | "lavender" | "sky" | "cream";
  className?: string;
}

const FLOWER_TINTS = {
  pink: { outer: "#f9a8d4", inner: "#fbcfe8", core: "#fde68a" },
  lavender: { outer: "#c4b5fd", inner: "#ede9fe", core: "#fef08a" },
  sky: { outer: "#93c5fd", inner: "#e0f2fe", core: "#fde68a" },
  cream: { outer: "#ffd6e7", inner: "#fff7fb", core: "#fbbf24" },
};

export const PastelFlower: React.FC<FlowerProps> = ({
  size = 64,
  tint = "pink",
  className = "",
}) => {
  const c = FLOWER_TINTS[tint];
  const uid = React.useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`pointer-events-none select-none ${className}`}
      style={{ filter: `drop-shadow(0 4px 14px ${c.outer}66)` }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`fl-${uid}`} cx="50%" cy="60%" r="60%">
          <stop offset="0%" stopColor={c.inner} />
          <stop offset="100%" stopColor={c.outer} />
        </radialGradient>
      </defs>
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 50 50)`}>
          <path
            d="M50 47 C36 33, 35 12, 50 9 C65 12, 64 33, 50 47 Z"
            fill={`url(#fl-${uid})`}
            opacity="0.93"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1"
          />
        </g>
      ))}
      <circle cx="50" cy="50" r="9.5" fill={c.core} />
      <circle cx="50" cy="50" r="4.5" fill="#fffbeb" opacity="0.85" />
    </svg>
  );
};

export const FloralCornerCluster: React.FC<{
  side: "left" | "right";
  className?: string;
}> = ({ side, className = "" }) => (
  <div
    className={`pointer-events-none select-none fixed bottom-0 z-10 ${
      side === "left" ? "left-0" : "right-0 scale-x-[-1]"
    } ${className}`}
    aria-hidden="true"
  >
    <div className="relative w-32 h-28 sm:w-48 sm:h-40 opacity-80">
      <div className="absolute -bottom-4 -left-4 animate-petal-sway">
        <PastelFlower size={86} tint="pink" />
      </div>
      <div
        className="absolute bottom-2 left-12 animate-petal-sway"
        style={{ animationDelay: "1.1s" }}
      >
        <PastelFlower size={62} tint="lavender" />
      </div>
      <div
        className="absolute bottom-14 -left-2 animate-petal-sway"
        style={{ animationDelay: "2.2s" }}
      >
        <PastelFlower size={50} tint="sky" />
      </div>
      <div
        className="absolute -bottom-2 left-24 animate-petal-sway hidden sm:block"
        style={{ animationDelay: "0.6s" }}
      >
        <PastelFlower size={44} tint="cream" />
      </div>
    </div>
  </div>
);

interface ConfettiCanvasProps {
  active: boolean;
  continuous?: boolean;
  burstKey?: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vRot: number;
  shape: "rect" | "circle" | "heart";
  life: number;
  maxLife: number;
}

const CONFETTI_COLORS = [
  "#ff99cc",
  "#f472b6",
  "#c4b5fd",
  "#a78bfa",
  "#7dd3fc",
  "#fde68a",
  "#ffffff",
  "#fbcfe8",
];

export const ConfettiCanvas: React.FC<ConfettiCanvasProps> = ({
  active,
  continuous = false,
  burstKey = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const piecesRef = useRef<ConfettiPiece[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const isMobile = window.innerWidth < 640;

    const spawnBurst = (count: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (let i = 0; i < count; i++) {
        const fromCenter = i % 2 === 0;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
        const speed = 3.5 + Math.random() * 8.5;
        piecesRef.current.push({
          x: fromCenter ? w * (0.25 + Math.random() * 0.5) : Math.random() * w,
          y: fromCenter ? h * (0.38 + Math.random() * 0.2) : -16 - Math.random() * 80,
          vx: fromCenter ? Math.cos(angle) * speed : (Math.random() - 0.5) * 2.2,
          vy: fromCenter ? Math.sin(angle) * speed : 1.5 + Math.random() * 3.2,
          size: 5 + Math.random() * 7,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.16,
          shape: i % 5 === 0 ? "heart" : i % 3 === 0 ? "circle" : "rect",
          life: 0,
          maxLife: 180 + Math.random() * 140,
        });
      }
    };

    if (active) {
      spawnBurst(isMobile ? 55 : 95);
    }

    let rafId = 0;
    let frame = 0;
    const render = () => {
      frame++;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      if (active && continuous && frame % (isMobile ? 16 : 9) === 0) {
        if (piecesRef.current.length < (isMobile ? 55 : 95)) {
          piecesRef.current.push({
            x: Math.random() * w,
            y: -14,
            vx: (Math.random() - 0.5) * 1.2,
            vy: 1.1 + Math.random() * 1.9,
            size: 4.5 + Math.random() * 5.5,
            color:
              CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.08,
            shape: Math.random() < 0.25 ? "heart" : Math.random() < 0.5 ? "circle" : "rect",
            life: 0,
            maxLife: 360,
          });
        }
      }

      const next: ConfettiPiece[] = [];
      for (const p of piecesRef.current) {
        p.life++;
        p.x += p.vx + Math.sin(p.life * 0.05) * 0.45;
        p.y += p.vy;
        p.vy += continuous && p.vy < 2.2 ? 0.015 : 0.085;
        p.vx *= 0.992;
        p.rot += p.vRot;

        const alpha = Math.max(0, 1 - Math.max(0, p.life - p.maxLife * 0.72) / (p.maxLife * 0.28));
        if (p.y < h + 40 && p.life < p.maxLife && alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;

          if (p.shape === "circle") {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === "heart") {
            const s = p.size * 0.55;
            ctx.beginPath();
            ctx.moveTo(0, s * 0.4);
            ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.9, -s * 1.2, 0, -s * 0.4);
            ctx.bezierCurveTo(s * 0.9, -s * 1.2, s, -s * 0.4, 0, s * 0.4);
            ctx.fill();
          } else {
            ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
          }
          ctx.restore();
          next.push(p);
        }
      }
      piecesRef.current = next;

      if (active || piecesRef.current.length > 0) {
        rafId = requestAnimationFrame(render);
      }
    };

    if (active || piecesRef.current.length > 0) {
      rafId = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, continuous, burstKey]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40"
      aria-hidden="true"
    />
  );
};
