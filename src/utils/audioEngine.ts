// Soft romantic pentatonic (Mohanam-inspired) procedural Web Audio engine
// 100% original synthesis — zero external network requests or licensing issues.
// Automatically supports switching to an owner-uploaded licensed track if provided.

const SCALE_NOTES: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  G3: 196.0,
  A3: 220.0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
};

// Gentle lyrical romantic phrase (16 bars, slow ~68 BPM dreamy cadence)
const MELODY_SEQ: Array<{ note: string | null; beats: number; chord?: string[] }> = [
  { note: "E5", beats: 1.5, chord: ["C3", "G3", "E4"] },
  { note: "D5", beats: 0.5 },
  { note: "C5", beats: 1 },
  { note: "A4", beats: 1 },
  { note: "G4", beats: 2, chord: ["A3", "E4", "C5"] },
  { note: "A4", beats: 1 },
  { note: "C5", beats: 1 },
  { note: "D5", beats: 1.5, chord: ["D3", "A3", "D4"] },
  { note: "E5", beats: 0.5 },
  { note: "G5", beats: 1.5 },
  { note: "E5", beats: 0.5 },
  { note: "D5", beats: 3, chord: ["G3", "D4", "G4"] },
  { note: null, beats: 1 },

  { note: "G5", beats: 1.5, chord: ["C3", "G3", "E4"] },
  { note: "E5", beats: 0.5 },
  { note: "D5", beats: 1 },
  { note: "C5", beats: 1 },
  { note: "A4", beats: 1.5, chord: ["A3", "E4", "C5"] },
  { note: "C5", beats: 0.5 },
  { note: "D5", beats: 1 },
  { note: "E5", beats: 1 },
  { note: "C5", beats: 1.5, chord: ["D3", "A3", "E4"] },
  { note: "A4", beats: 0.5 },
  { note: "G4", beats: 1.5 },
  { note: "A4", beats: 0.5 },
  { note: "C5", beats: 3.5, chord: ["C3", "G3", "E4"] },
  { note: null, beats: 0.5 },
];

class RomanticMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stepTimer: number | null = null;
  private stepIdx = 0;

  private customAudio: HTMLAudioElement | null = null;
  private customUrl: string | null = null;

  private isEnabled = false;
  private isDucked = false; // true when Stage 7 voice or video is actively playing
  private volume = 0.42;

  private getEffectiveVolume(): number {
    if (!this.isEnabled || this.isDucked) return 0;
    return Math.max(0, Math.min(1, this.volume));
  }

  public setCustomTrack(url: string | null): void {
    if (this.customUrl === url) return;
    this.stopCustomAudio();
    this.customUrl = url;

    if (url) {
      const audio = new Audio(url);
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = this.getEffectiveVolume();
      this.customAudio = audio;
      if (this.isEnabled && !this.isDucked) {
        this.stopSynthLoop();
        audio.play().catch(() => {});
      }
    } else if (this.isEnabled && !this.isDucked) {
      this.startSynthLoop();
    }
  }

  private stopCustomAudio(): void {
    if (this.customAudio) {
      try {
        this.customAudio.pause();
        this.customAudio.src = "";
      } catch {
        // ignore
      }
      this.customAudio = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType = "sine",
    attack = 0.06
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Gentle soft low-pass for warm dreamy timbre
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1600, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + durationSec + 0.08);
  }

  private playFluteBellNote(freq: number, durationSec: number): void {
    // Soft bell fundamental + delicate flute shimmer harmonic
    this.playTone(freq, durationSec * 1.15, 0.17, "sine", 0.045);
    this.playTone(freq * 2, durationSec * 0.55, 0.032, "triangle", 0.02);
  }

  private playWarmPadChord(notes: string[], durationSec: number): void {
    for (const n of notes) {
      const f = SCALE_NOTES[n];
      if (f) {
        this.playTone(f, durationSec, 0.045, "sine", 0.45);
      }
    }
  }

  private startSynthLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(
      this.getEffectiveVolume(),
      now + 0.9
    );

    if (this.stepTimer !== null) return;

    const beatMs = 680; // dreamy slow lyrical pace
    const tick = () => {
      if (!this.isEnabled || this.isDucked || this.customAudio) {
        this.stepTimer = null;
        return;
      }
      const item = MELODY_SEQ[this.stepIdx % MELODY_SEQ.length];
      this.stepIdx = (this.stepIdx + 1) % MELODY_SEQ.length;

      const durSec = (item.beats * beatMs) / 1000;
      if (item.chord) {
        this.playWarmPadChord(item.chord, (4 * beatMs) / 1000);
      }
      if (item.note && SCALE_NOTES[item.note]) {
        this.playFluteBellNote(SCALE_NOTES[item.note], Math.max(0.7, durSec));
      }

      this.stepTimer = window.setTimeout(tick, item.beats * beatMs);
    };

    tick();
  }

  private stopSynthLoop(): void {
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0, now + 0.4);
    }
  }

  public start(): void {
    this.isEnabled = true;
    if (this.isDucked) return;

    if (this.customAudio) {
      this.customAudio.volume = this.getEffectiveVolume();
      this.customAudio.play().catch(() => {});
    } else {
      this.startSynthLoop();
    }
  }

  public stop(): void {
    this.isEnabled = false;
    this.stopSynthLoop();
    if (this.customAudio) {
      this.customAudio.pause();
    }
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    const eff = this.getEffectiveVolume();
    if (this.customAudio) {
      this.customAudio.volume = eff;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(eff, now + 0.15);
    }
  }

  public setDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;

    if (ducked) {
      this.stopSynthLoop();
      if (this.customAudio) {
        this.customAudio.pause();
      }
    } else if (this.isEnabled) {
      if (this.customAudio) {
        this.customAudio.volume = this.getEffectiveVolume();
        this.customAudio.play().catch(() => {});
      } else {
        this.startSynthLoop();
      }
    }
  }

  public playChime(type: "sparkle" | "correct" | "wrong" | "heart" | "celebrate"): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const playQuick = (freq: number, delay: number, dur: number, vol = 0.08) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type === "wrong" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + delay);
        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.05);
      };

      if (type === "sparkle") {
        playQuick(587.33, 0, 0.25, 0.05);
        playQuick(880, 0.07, 0.35, 0.05);
      } else if (type === "heart") {
        playQuick(659.25, 0, 0.2, 0.07);
        playQuick(987.77, 0.06, 0.28, 0.06);
      } else if (type === "correct") {
        playQuick(523.25, 0, 0.25, 0.08);
        playQuick(659.25, 0.09, 0.28, 0.08);
        playQuick(783.99, 0.18, 0.36, 0.08);
        playQuick(1046.5, 0.27, 0.55, 0.07);
      } else if (type === "wrong") {
        playQuick(280, 0, 0.2, 0.06);
        playQuick(240, 0.11, 0.28, 0.05);
      } else if (type === "celebrate") {
        [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, idx) =>
          playQuick(f, idx * 0.085, 0.65, 0.07)
        );
      }
    } catch {
      // ignore audio context restrictions
    }
  }
}

export const musicEngine = new RomanticMusicEngine();
