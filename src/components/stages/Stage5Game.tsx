import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Heart,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { ConfettiCanvas } from "../MagicalMotifs";
import { musicEngine } from "../../utils/audioEngine";

interface Stage5GameProps {
  onContinue: () => void;
  replaySignal?: number;
}

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  tint: "pink" | "lavender" | "sky" | "cream";
  bouncy?: boolean;
}

interface CollectibleHeart {
  id: number;
  x: number;
  y: number;
  r: number;
  collected: boolean;
  phase: number;
  gold?: boolean;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const WORLD_WIDTH = 2150;
const WORLD_HEIGHT = 460;

const PLATFORMS: Platform[] = [
  { x: 20, y: 375, w: 220, h: 36, tint: "cream" }, // START platform
  { x: 295, y: 325, w: 155, h: 32, tint: "pink" },
  { x: 500, y: 265, w: 145, h: 32, tint: "lavender", bouncy: true },
  { x: 700, y: 340, w: 165, h: 32, tint: "sky" },
  { x: 920, y: 270, w: 155, h: 32, tint: "pink" },
  { x: 1125, y: 205, w: 145, h: 32, tint: "cream" },
  { x: 1325, y: 315, w: 170, h: 32, tint: "lavender", bouncy: true },
  { x: 1550, y: 250, w: 150, h: 32, tint: "sky" },
  { x: 1755, y: 300, w: 110, h: 30, tint: "pink" },
  { x: 1890, y: 355, w: 235, h: 40, tint: "cream" }, // GOAL platform
];

const INITIAL_HEARTS: Omit<CollectibleHeart, "collected">[] = [
  { id: 1, x: 220, y: 310, r: 15, phase: 0 },
  { id: 2, x: 372, y: 262, r: 15, phase: 0.7 },
  { id: 3, x: 572, y: 188, r: 16, phase: 1.4, gold: true },
  { id: 4, x: 675, y: 150, r: 15, phase: 2.1 },
  { id: 5, x: 785, y: 280, r: 15, phase: 2.7 },
  { id: 6, x: 995, y: 208, r: 15, phase: 3.3 },
  { id: 7, x: 1198, y: 136, r: 16, phase: 4.0, gold: true },
  { id: 8, x: 1300, y: 235, r: 15, phase: 4.6 },
  { id: 9, x: 1410, y: 220, r: 15, phase: 5.1 },
  { id: 10, x: 1625, y: 185, r: 15, phase: 5.7 },
  { id: 11, x: 1810, y: 225, r: 15, phase: 0.4 },
  { id: 12, x: 1935, y: 265, r: 16, phase: 1.8, gold: true },
];

const TOTAL_HEARTS = INITIAL_HEARTS.length;
const GOAL_X = 2005;
const GOAL_Y = 355;

export const Stage5Game: React.FC<Stage5GameProps> = ({
  onContinue,
  replaySignal = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"ready" | "playing" | "won">("ready");
  const [heartsCollected, setHeartsCollected] = useState(0);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);

  // Mutable live game state for silky-smooth 60fps without React re-render overhead
  const stateRef = useRef({
    phase: "ready" as "ready" | "playing" | "won",
    player: {
      x: 110,
      y: 328,
      vx: 0,
      vy: 0,
      r: 20,
      facing: 1,
      wingPhase: 0,
      onGround: false,
      blinkTimer: 0,
    },
    cameraX: 0,
    hearts: INITIAL_HEARTS.map((h) => ({ ...h, collected: false })),
    particles: [] as SparkParticle[],
    collectedCount: 0,
    score: 0,
    time: 0,
    input: { left: false, right: false, up: false },
    pointerBoost: false,
    progressPct: 0,
  });

  const resetWorld = useCallback((nextPhase: "ready" | "playing") => {
    const s = stateRef.current;
    s.phase = nextPhase;
    s.player = {
      x: 110,
      y: 326,
      vx: 0,
      vy: 0,
      r: 20,
      facing: 1,
      wingPhase: 0,
      onGround: false,
      blinkTimer: 0,
    };
    s.cameraX = 0;
    s.hearts = INITIAL_HEARTS.map((h) => ({ ...h, collected: false }));
    s.particles = [];
    s.collectedCount = 0;
    s.score = 0;
    s.input = { left: false, right: false, up: false };
    s.pointerBoost = false;
    s.progressPct = 0;
    setHeartsCollected(0);
    setScore(0);
    setPhase(nextPhase);
  }, []);

  // Support external replay trigger from Owner Dashboard
  useEffect(() => {
    if (replaySignal > 0) {
      resetWorld("playing");
    }
  }, [replaySignal, resetWorld]);

  const startGame = () => {
    musicEngine.playChime("sparkle");
    resetWorld("playing");
  };

  // Prevent keyboard scrolling during active gameplay
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isGameKey = [
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
        " ",
        "a",
        "d",
        "w",
      ].includes(key);

      if (isGameKey && stateRef.current.phase === "playing") {
        e.preventDefault();
      }
      if (key === "arrowleft" || key === "a") stateRef.current.input.left = true;
      if (key === "arrowright" || key === "d") stateRef.current.input.right = true;
      if (key === "arrowup" || key === "w" || key === " ") {
        stateRef.current.input.up = true;
      }
    };

    const up = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "arrowleft" || key === "a") stateRef.current.input.left = false;
      if (key === "arrowright" || key === "d") stateRef.current.input.right = false;
      if (key === "arrowup" || key === "w" || key === " ") {
        stateRef.current.input.up = false;
      }
    };

    const blur = () => {
      stateRef.current.input = { left: false, right: false, up: false };
    };

    window.addEventListener("keydown", down, { passive: false });
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  // Lock page vertical bounce while actively playing on mobile
  useEffect(() => {
    if (phase !== "playing") return;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [phase]);

  // Main Canvas 60fps loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let viewW = 800;
    const viewH = WORLD_HEIGHT;

    // Cross-browser rounded rect helper (safe on older Android WebViews)
    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const cssW = Math.max(280, rect.width);
      const cssH =
        cssW < 540
          ? Math.min(380, Math.max(295, Math.round(window.innerHeight * 0.45)))
          : WORLD_HEIGHT;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const uniformScale = cssH / WORLD_HEIGHT;
      viewW = cssW / uniformScale;

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      ctx.setTransform(dpr * uniformScale, 0, 0, dpr * uniformScale, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const drawHeart = (
      cx: number,
      cy: number,
      size: number,
      fill: string,
      glow?: string
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.42);
      ctx.bezierCurveTo(-size * 1.1, -size * 0.28, -size * 0.85, -size * 1.05, 0, -size * 0.35);
      ctx.bezierCurveTo(size * 0.85, -size * 1.05, size * 1.1, -size * 0.28, 0, size * 0.42);
      ctx.fill();

      // Tiny glossy highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.62)";
      ctx.beginPath();
      ctx.ellipse(-size * 0.28, -size * 0.35, size * 0.16, size * 0.1, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawCloudPlatform = (p: Platform) => {
      const palette = {
        pink: { top: "#ffe4f1", body: "#f9a8d4", rim: "#ffffff" },
        lavender: { top: "#f3e8ff", body: "#c4b5fd", rim: "#ffffff" },
        sky: { top: "#e0f2fe", body: "#93c5fd", rim: "#ffffff" },
        cream: { top: "#fffaf5", body: "#fbcfe8", rim: "#ffffff" },
      }[p.tint];

      ctx.save();
      ctx.shadowColor = "rgba(61, 27, 94, 0.24)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;

      // Soft bottom cloud body
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, palette.top);
      grad.addColorStop(1, palette.body);
      ctx.fillStyle = grad;

      drawRoundedRect(p.x, p.y + 4, p.w, p.h - 4, 18);
      ctx.fill();

      // Fluffy cloud puffs along top edge
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = palette.top;
      const puffCount = Math.max(3, Math.floor(p.w / 36));
      for (let i = 0; i < puffCount; i++) {
        const px = p.x + 18 + (i * (p.w - 36)) / Math.max(1, puffCount - 1);
        const pr = i % 2 === 0 ? 15 : 12;
        ctx.beginPath();
        ctx.arc(px, p.y + 8, pr, Math.PI, 0);
        ctx.fill();
      }

      // Highlight rim
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1.5;
      drawRoundedRect(p.x + 2, p.y + 5, p.w - 4, p.h - 8, 16);
      ctx.stroke();

      // Bouncy sparkle icon cue
      if (p.bouncy) {
        ctx.fillStyle = "#7c3aed";
        ctx.font = "bold 11px Quicksand, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("✦ BOUNCE ✦", p.x + p.w / 2, p.y + 24);
      }
      ctx.restore();
    };

    const drawCuteCharacter = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      facing: number,
      wingPhase: number,
      time: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      const tilt = Math.max(-0.24, Math.min(0.24, vx * 0.00075 + vy * 0.0003));
      ctx.rotate(tilt);

      const flap = Math.sin(wingPhase) * 0.45;

      // Magical butterfly wings behind character
      ctx.save();
      ctx.shadowColor = "#f472b6";
      ctx.shadowBlur = 10;

      // Left wing
      ctx.save();
      ctx.translate(-8, -2);
      ctx.rotate(-0.35 + flap);
      const wGrad = ctx.createRadialGradient(-8, -4, 2, -10, -4, 20);
      wGrad.addColorStop(0, "#ffffff");
      wGrad.addColorStop(0.5, "#fbcfe8");
      wGrad.addColorStop(1, "#c084fc");
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.ellipse(-11, -5, 14, 9, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-8, 6, 9, 6, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Right wing
      ctx.save();
      ctx.translate(8, -2);
      ctx.rotate(0.35 - flap);
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.ellipse(11, -5, 14, 9, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(8, 6, 9, 6, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();

      // Soft warm halo
      const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 30);
      halo.addColorStop(0, "rgba(255, 232, 246, 0.55)");
      halo.addColorStop(1, "rgba(255, 232, 246, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();

      // Cute plump pastel heart-star sprite body
      const bodyGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, 21);
      bodyGrad.addColorStop(0, "#fff8fc");
      bodyGrad.addColorStop(0.65, "#ffd1e8");
      bodyGrad.addColorStop(1, "#f472b6");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 18.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.88)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Little golden crown/bow on top
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.moveTo(-7, -17);
      ctx.lineTo(-4, -24);
      ctx.lineTo(0, -19);
      ctx.lineTo(4, -24);
      ctx.lineTo(7, -17);
      ctx.closePath();
      ctx.fill();

      // Expressive blinking eyes
      const eyeShift = facing * 3;
      const isBlinking = Math.sin(time * 1.4) > 0.96;
      ctx.fillStyle = "#3b1757";
      if (isBlinking) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#3b1757";
        ctx.beginPath();
        ctx.moveTo(-7 + eyeShift, -2);
        ctx.lineTo(-3 + eyeShift, -2);
        ctx.moveTo(3 + eyeShift, -2);
        ctx.lineTo(7 + eyeShift, -2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(-5.2 + eyeShift, -2.5, 2.7, 0, Math.PI * 2);
        ctx.arc(5.2 + eyeShift, -2.5, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-4.3 + eyeShift, -3.5, 1, 0, Math.PI * 2);
        ctx.arc(6.1 + eyeShift, -3.5, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rosy cheeks
      ctx.fillStyle = "rgba(244, 114, 182, 0.45)";
      ctx.beginPath();
      ctx.ellipse(-9.5 + eyeShift, 2.5, 3.2, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(9.5 + eyeShift, 2.5, 3.2, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sweet smile
      ctx.strokeStyle = "#4c1d95";
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(eyeShift, 2.2, 3.8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      ctx.restore();
    };

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
      const s = stateRef.current;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        s.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 30,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          size: 2.5 + Math.random() * 4,
          color,
        });
      }
    };

    let last = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const s = stateRef.current;
      s.time += dt;

      // Update physics when playing
      if (s.phase === "playing") {
        const p = s.player;
        const moveAccel = 860;
        const maxVx = 250;
        const gravity = 470;
        const flyThrust = 1040;

        if (s.input.left) {
          p.vx -= moveAccel * dt;
          p.facing = -1;
        }
        if (s.input.right) {
          p.vx += moveAccel * dt;
          p.facing = 1;
        }
        if (!s.input.left && !s.input.right) {
          p.vx *= Math.pow(0.0015, dt);
          if (Math.abs(p.vx) < 6) p.vx = 0;
        }
        p.vx = Math.max(-maxVx, Math.min(maxVx, p.vx));

        if (s.input.up) {
          p.vy -= flyThrust * dt;
          p.vy = Math.max(-290, p.vy);
          p.wingPhase += dt * 26;
          if (Math.random() < 0.38) {
            s.particles.push({
              x: p.x + (Math.random() - 0.5) * 14,
              y: p.y + 14,
              vx: (Math.random() - 0.5) * 28,
              vy: 30 + Math.random() * 45,
              life: 0,
              maxLife: 0.35,
              size: 2.5 + Math.random() * 2.5,
              color: Math.random() < 0.5 ? "#fbcfe8" : "#fde68a",
            });
          }
        } else {
          p.wingPhase += dt * (p.onGround ? 6 : 11);
        }

        p.vy += gravity * dt;
        p.vy = Math.min(360, p.vy);

        const prevBottom = p.y + p.r;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // World bounds
        if (p.x < 28) {
          p.x = 28;
          p.vx = Math.max(0, p.vx);
        }
        if (p.x > WORLD_WIDTH - 28) {
          p.x = WORLD_WIDTH - 28;
          p.vx = Math.min(0, p.vx);
        }
        if (p.y < 30) {
          p.y = 30;
          p.vy = Math.max(0, p.vy);
        }

        // Cloud platform landing
        p.onGround = false;
        for (const plat of PLATFORMS) {
          const withinX = p.x + p.r * 0.6 > plat.x + 4 && p.x - p.r * 0.6 < plat.x + plat.w - 4;
          const platTop = plat.y + 2;
          if (withinX && p.vy >= 0 && prevBottom <= platTop + 14 && p.y + p.r >= platTop) {
            p.y = platTop - p.r;
            if (plat.bouncy) {
              p.vy = -345;
              spawnParticles(p.x, platTop, "#e9d5ff", 8);
              musicEngine.playChime("sparkle");
            } else {
              p.vy = 0;
              p.onGround = true;
            }
          }
        }

        // Soft cloud safety net at bottom (never frustrating death — gentle upward puff!)
        if (p.y > WORLD_HEIGHT - 22) {
          p.y = WORLD_HEIGHT - 22;
          p.vy = -295;
          spawnParticles(p.x, WORLD_HEIGHT - 10, "#ffffff", 7);
        }

        // Collect floating hearts
        for (const h of s.hearts) {
          if (h.collected) continue;
          const hy = h.y + Math.sin(s.time * 3 + h.phase) * 7;
          const dx = p.x - h.x;
          const dy = p.y - hy;
          if (dx * dx + dy * dy < (p.r + h.r + 6) * (p.r + h.r + 6)) {
            h.collected = true;
            s.collectedCount += 1;
            const pts = h.gold ? 200 : 100;
            s.score += pts;
            setHeartsCollected(s.collectedCount);
            setScore(s.score);
            spawnParticles(h.x, hy, h.gold ? "#fde68a" : "#ff85c0", 14);
            musicEngine.playChime("heart");
          }
        }

        // Smooth camera follow
        const targetCam = Math.max(
          0,
          Math.min(WORLD_WIDTH - viewW, p.x - viewW * 0.36)
        );
        s.cameraX += (targetCam - s.cameraX) * Math.min(1, dt * 6.5);

        // Goal check!
        const distGoal = Math.hypot(p.x - GOAL_X, p.y - (GOAL_Y - 52));
        if (distGoal < 58) {
          s.phase = "won";
          const bonus = s.collectedCount === TOTAL_HEARTS ? 500 : 250;
          s.score += bonus;
          setScore(s.score);
          setBestScore((prev) => Math.max(prev, s.score));
          setPhase("won");
          setConfettiKey((k) => k + 1);
          spawnParticles(GOAL_X, GOAL_Y - 55, "#fde68a", 30);
          spawnParticles(GOAL_X, GOAL_Y - 55, "#f9a8d4", 26);
          musicEngine.playChime("celebrate");
        }
      } else {
        // Gentle idle hover
        s.player.wingPhase += dt * 7;
      }

      // Update sparkle particles
      const alive: SparkParticle[] = [];
      for (const pt of s.particles) {
        pt.life += dt;
        if (pt.life < pt.maxLife) {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 120 * dt;
          alive.push(pt);
        }
      }
      s.particles = alive;

      /* ---------- RENDER DREAMY SKY WORLD ---------- */
      ctx.clearRect(0, 0, viewW, viewH);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, viewH);
      sky.addColorStop(0, "#4c3b96");
      sky.addColorStop(0.42, "#8f75cf");
      sky.addColorStop(0.76, "#e39ed0");
      sky.addColorStop(1, "#ffd4e8");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, viewH);

      // Soft pastel moon/sun glow
      const moonX = viewW * 0.78 - s.cameraX * 0.05;
      const moonGrad = ctx.createRadialGradient(moonX, 88, 12, moonX, 88, 130);
      moonGrad.addColorStop(0, "rgba(255, 250, 232, 0.92)");
      moonGrad.addColorStop(0.3, "rgba(254, 240, 138, 0.35)");
      moonGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(moonX, 88, 130, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling background stars (parallax)
      for (let i = 0; i < 34; i++) {
        const sx = ((i * 197 + 45) % (WORLD_WIDTH * 0.7)) - s.cameraX * 0.22;
        const wrappedX = ((sx % (viewW + 80)) + (viewW + 80)) % (viewW + 80) - 40;
        const sy = 22 + ((i * 61) % 210);
        const alpha = 0.35 + 0.65 * Math.abs(Math.sin(s.time * 1.8 + i));
        ctx.fillStyle = i % 3 === 0 ? `rgba(254,240,138,${alpha})` : `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(wrappedX, sy, i % 4 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax drifting distant clouds
      ctx.fillStyle = "rgba(255, 244, 252, 0.25)";
      for (let i = 0; i < 8; i++) {
        const cx = ((i * 340 - s.cameraX * 0.32 - s.time * 9) % (viewW + 340) + (viewW + 340)) % (viewW + 340) - 140;
        const cy = 95 + (i % 3) * 85;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.arc(cx + 30, cy - 10, 42, 0, Math.PI * 2);
        ctx.arc(cx + 66, cy, 30, 0, Math.PI * 2);
        ctx.fill();
      }

      // Camera space
      ctx.save();
      ctx.translate(-s.cameraX, 0);

      // Soft bottom cloud safety mist
      const mist = ctx.createLinearGradient(0, WORLD_HEIGHT - 44, 0, WORLD_HEIGHT);
      mist.addColorStop(0, "rgba(255,255,255,0)");
      mist.addColorStop(1, "rgba(255,245,252,0.7)");
      ctx.fillStyle = mist;
      ctx.fillRect(s.cameraX, WORLD_HEIGHT - 44, viewW, 44);

      // Draw START arch banner
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(62, 376);
      ctx.lineTo(62, 290);
      ctx.quadraticCurveTo(110, 255, 158, 290);
      ctx.lineTo(158, 376);
      ctx.stroke();
      ctx.fillStyle = "rgba(244,114,182,0.88)";
      drawRoundedRect(74, 270, 72, 22, 11);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px Quicksand, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("START ♥", 110, 285);
      ctx.restore();

      // Draw GOAL radiant heart portal arch
      ctx.save();
      const pulse = 1 + Math.sin(s.time * 3.5) * 0.06;
      const goalGlow = ctx.createRadialGradient(
        GOAL_X,
        GOAL_Y - 55,
        10,
        GOAL_X,
        GOAL_Y - 55,
        85 * pulse
      );
      goalGlow.addColorStop(0, "rgba(254, 240, 138, 0.78)");
      goalGlow.addColorStop(0.5, "rgba(244, 114, 182, 0.35)");
      goalGlow.addColorStop(1, "rgba(244, 114, 182, 0)");
      ctx.fillStyle = goalGlow;
      ctx.beginPath();
      ctx.arc(GOAL_X, GOAL_Y - 55, 85 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 6;
      ctx.shadowColor = "#fde68a";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(GOAL_X, GOAL_Y - 48, 42, Math.PI, 0);
      ctx.lineTo(GOAL_X + 42, GOAL_Y);
      ctx.moveTo(GOAL_X - 42, GOAL_Y - 48);
      ctx.lineTo(GOAL_X - 42, GOAL_Y);
      ctx.stroke();

      ctx.shadowBlur = 0;
      drawHeart(GOAL_X, GOAL_Y - 102 + Math.sin(s.time * 3) * 4, 15, "#f472b6", "#fbcfe8");
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px Quicksand, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GOAL ✨", GOAL_X, GOAL_Y - 52);
      ctx.restore();

      // Draw platforms
      for (const plat of PLATFORMS) {
        if (plat.x + plat.w < s.cameraX - 40 || plat.x > s.cameraX + viewW + 40) continue;
        drawCloudPlatform(plat);
      }

      // Subtle guide sparkles pointing right
      for (const h of s.hearts) {
        if (h.collected) continue;
        const hy = h.y + Math.sin(s.time * 3 + h.phase) * 7;
        drawHeart(
          h.x,
          hy,
          h.r,
          h.gold ? "#fde68a" : "#ff6ea8",
          h.gold ? "#fef08a" : "#ffb3d9"
        );
      }

      // Draw particles
      for (const pt of s.particles) {
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw cute flying player
      const hoverY = s.phase === "ready" ? Math.sin(s.time * 3) * 6 : 0;
      drawCuteCharacter(
        s.player.x,
        s.player.y + hoverY,
        s.player.vx,
        s.player.vy,
        s.player.facing,
        s.player.wingPhase,
        s.time
      );

      ctx.restore(); // exit camera space

      // Subtle mini distance bar inside top of canvas showing distance to Goal Arch
      const pct = Math.max(0, Math.min(1, (s.player.x - 110) / (GOAL_X - 110)));
      const barW = Math.min(200, viewW * 0.42);
      const barX = (viewW - barW) / 2;
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      drawRoundedRect(barX, 14, barW, 8, 99);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      drawRoundedRect(barX, 14, Math.max(8, barW * pct), 8, 99);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "bold 10px Quicksand, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("START", barX - 6, 21);
      ctx.textAlign = "left";
      ctx.fillText("GOAL", barX + barW + 6, 21);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const setControl = (key: "left" | "right" | "up", active: boolean) => {
    stateRef.current.input[key] = active;
  };

  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-3 sm:px-6 py-12 sm:py-14 text-center">
      <ConfettiCanvas active={confettiKey > 0} burstKey={confettiKey} />

      <div className="relative z-20 w-full max-w-[920px] mx-auto flex flex-col items-center">
        {/* Compact header */}
        <div className="mb-3 flex flex-col sm:flex-row items-center justify-between w-full gap-2 px-1">
          <div className="text-center sm:text-left">
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-white text-glow-soft leading-tight">
              Flying Hearts Sky Adventure ❤️🦋
            </h2>
            <p className="text-xs sm:text-sm text-pink-100/85">
              Collect floating hearts &amp; fly to the golden Goal Arch!
            </p>
          </div>

          {/* Score & Restart HUD */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="glass-dream rounded-full px-3.5 py-1.5 flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white">
              <Heart className="w-4 h-4 fill-pink-400 text-pink-200" />
              <span>
                {heartsCollected}/{TOTAL_HEARTS}
              </span>
            </div>
            <div className="glass-dream rounded-full px-3.5 py-1.5 flex items-center gap-1.5 text-xs sm:text-sm font-bold text-amber-100">
              <Sparkles className="w-4 h-4 text-amber-200" />
              <span>{score}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                musicEngine.playChime("sparkle");
                resetWorld("playing");
              }}
              className="glass-dream hover:bg-white/25 rounded-full p-2 text-white transition-colors"
              aria-label="Restart Flying Hearts game"
              title="Restart game"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Game Canvas Frame */}
        <div
          className="relative w-full overflow-hidden rounded-3xl border-2 border-white/45 shadow-[0_24px_70px_rgba(30,10,58,0.45)] select-none"
          style={{ touchAction: "none" }}
        >
          <canvas
            ref={canvasRef}
            className="block w-full"
            style={{ touchAction: "none" }}
          />

          {/* READY OVERLAY */}
          {phase === "ready" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#23103f]/55 backdrop-blur-sm p-5 text-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-dark-dream rounded-3xl p-6 sm:p-8 max-w-md border border-white/35"
              >
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-pink-200 mb-2">
                  Ready to Fly?
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-bold text-white text-glow-soft">
                  Catch the Hearts! 💖
                </h3>
                <p className="mt-2.5 text-xs sm:text-sm text-pink-50/90 leading-relaxed">
                  Guide your cute winged fairy across the fluffy pastel clouds, bounce off
                  lavender clouds, collect glowing hearts, and reach the shimmering{" "}
                  <strong className="text-amber-200">GOAL</strong> arch.
                </p>
                <p className="mt-2 text-[11px] text-purple-200/85">
                  Desktop: Arrow keys / WASD + Space &nbsp;•&nbsp; Mobile: Touch buttons below
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="btn-magic mt-5 inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-base font-bold text-white border border-white/50"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Start Game</span>
                </button>
              </motion.div>
            </div>
          )}

          {/* WINNING CELEBRATION OVERLAY */}
          {phase === "won" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#23103f]/65 backdrop-blur-md p-4 sm:p-6 text-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 220, damping: 18 }}
                className="glass-dark-dream rounded-3xl p-5 sm:p-8 max-w-md w-full border border-amber-200/50"
              >
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 to-pink-300 text-purple-950 shadow-lg">
                  <Trophy className="w-6 h-6" />
                </div>
                <h3 className="font-display text-3xl sm:text-4xl font-bold text-white text-glow-gold">
                  You Made It! 🎉❤️
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-pink-100">
                  {heartsCollected === TOTAL_HEARTS
                    ? "Incredible! You collected EVERY SINGLE heart in the sky!"
                    : `You collected ${heartsCollected} of ${TOTAL_HEARTS} magical hearts and reached the Goal!`}
                </p>
                <div className="mt-4 flex items-center justify-center gap-3 text-xs sm:text-sm font-bold">
                  <span className="rounded-full bg-white/15 px-3.5 py-1.5 text-amber-200 border border-white/20">
                    Score: {score}
                  </span>
                  {bestScore > 0 && (
                    <span className="rounded-full bg-white/15 px-3.5 py-1.5 text-pink-200 border border-white/20">
                      Best: {bestScore}
                    </span>
                  )}
                </div>

                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      musicEngine.playChime("sparkle");
                      resetWorld("playing");
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-white/18 hover:bg-white/28 px-5 py-3 text-sm font-bold text-white border border-white/30 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      musicEngine.playChime("sparkle");
                      onContinue();
                    }}
                    className="btn-magic w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm sm:text-base font-bold text-white border border-white/50"
                  >
                    <span>Open Your Letter ❤️</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </div>

        {/* Android-Friendly Touch Controls (Zero scroll interference!) */}
        <div
          className="mt-4 w-full flex items-center justify-between gap-4 px-1 select-none"
          style={{ touchAction: "none" }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Left / Right thumb buttons */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setControl("left", true);
              }}
              onPointerUp={() => setControl("left", false)}
              onPointerCancel={() => setControl("left", false)}
              onPointerLeave={() => setControl("left", false)}
              className="glass-dream active:scale-95 active:bg-pink-400/45 flex h-14 w-16 sm:h-14 sm:w-18 items-center justify-center rounded-2xl text-white shadow-lg border border-white/40"
              aria-label="Move left"
              style={{ touchAction: "none" }}
            >
              <ArrowLeft className="w-7 h-7" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setControl("right", true);
              }}
              onPointerUp={() => setControl("right", false)}
              onPointerCancel={() => setControl("right", false)}
              onPointerLeave={() => setControl("right", false)}
              className="glass-dream active:scale-95 active:bg-pink-400/45 flex h-14 w-16 sm:h-14 sm:w-18 items-center justify-center rounded-2xl text-white shadow-lg border border-white/40"
              aria-label="Move right"
              style={{ touchAction: "none" }}
            >
              <ArrowRight className="w-7 h-7" />
            </button>
          </div>

          <p className="hidden md:block text-xs text-pink-100/75 font-medium">
            Hold <strong>← / →</strong> (or A/D) to steer &amp; <strong>Space / ↑</strong> (or W) to fly
          </p>

          {/* Fly Up button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setControl("up", true);
            }}
            onPointerUp={() => setControl("up", false)}
            onPointerCancel={() => setControl("up", false)}
            onPointerLeave={() => setControl("up", false)}
            className="btn-magic active:scale-95 flex h-14 px-6 sm:px-8 items-center justify-center gap-2 rounded-2xl text-white font-bold text-sm sm:text-base border border-white/55"
            aria-label="Fly upward"
            style={{ touchAction: "none" }}
          >
            <ArrowUp className="w-6 h-6" />
            <span>FLY</span>
          </button>
        </div>
      </div>
    </section>
  );
};
