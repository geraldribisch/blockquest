/**
 * Short sound effects generated with the Web Audio API (no sound files).
 * All sounds are friendly – there is no "failure" sound (U3).
 */
export type SoundName = 'tap' | 'break' | 'pickup' | 'rare' | 'craft' | 'place' | 'remove' | 'nope' | 'click' | 'open';

interface Tone {
  f: number;
  /** end frequency (slide) */
  f2?: number;
  t: number;
  d: number;
  type?: OscillatorType;
  v?: number;
}

const SOUNDS: Record<SoundName, Tone[]> = {
  tap: [{ f: 180, f2: 90, t: 0, d: 0.06, type: 'square', v: 0.12 }],
  break: [
    { f: 220, f2: 60, t: 0, d: 0.12, type: 'square', v: 0.14 },
    { f: 140, f2: 50, t: 0.05, d: 0.12, type: 'triangle', v: 0.14 },
  ],
  pickup: [
    { f: 660, t: 0, d: 0.07, type: 'square', v: 0.08 },
    { f: 990, t: 0.07, d: 0.1, type: 'square', v: 0.08 },
  ],
  rare: [
    { f: 523, t: 0, d: 0.12, type: 'square', v: 0.09 },
    { f: 659, t: 0.12, d: 0.12, type: 'square', v: 0.09 },
    { f: 784, t: 0.24, d: 0.12, type: 'square', v: 0.09 },
    { f: 1047, t: 0.36, d: 0.3, type: 'square', v: 0.09 },
  ],
  craft: [
    { f: 392, t: 0, d: 0.08, type: 'triangle', v: 0.15 },
    { f: 523, t: 0.08, d: 0.08, type: 'triangle', v: 0.15 },
    { f: 784, t: 0.16, d: 0.18, type: 'triangle', v: 0.15 },
  ],
  place: [{ f: 140, f2: 110, t: 0, d: 0.09, type: 'triangle', v: 0.2 }],
  remove: [{ f: 300, f2: 520, t: 0, d: 0.1, type: 'triangle', v: 0.15 }],
  nope: [
    { f: 330, t: 0, d: 0.08, type: 'sine', v: 0.15 },
    { f: 262, t: 0.09, d: 0.12, type: 'sine', v: 0.15 },
  ],
  click: [{ f: 880, t: 0, d: 0.03, type: 'square', v: 0.05 }],
  open: [
    { f: 440, t: 0, d: 0.05, type: 'triangle', v: 0.12 },
    { f: 660, t: 0.05, d: 0.07, type: 'triangle', v: 0.12 },
  ],
};

export class SoundBoard {
  private ctx: AudioContext | null = null;

  constructor(private enabled: () => boolean) {}

  play(name: SoundName): void {
    if (!this.enabled()) return;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      const now = this.ctx.currentTime + 0.01;
      for (const tone of SOUNDS[name]) this.tone(this.ctx, now, tone);
      document.documentElement.dataset.lastSound = name;
    } catch {
      /* audio not available – the game works without it */
    }
  }

  private tone(ctx: AudioContext, now: number, t: Tone): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = t.type ?? 'square';
    osc.frequency.setValueAtTime(t.f, now + t.t);
    if (t.f2) osc.frequency.exponentialRampToValueAtTime(t.f2, now + t.t + t.d);
    const v = t.v ?? 0.1;
    gain.gain.setValueAtTime(0.0001, now + t.t);
    gain.gain.exponentialRampToValueAtTime(v, now + t.t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + t.t + t.d);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + t.t);
    osc.stop(now + t.t + t.d + 0.02);
  }
}
