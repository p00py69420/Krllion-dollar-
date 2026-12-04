'use client';
import type { Music } from '@/stories/types';

/**
 * Story sound: every effect is synthesised with Web Audio (no sample files, nothing to license).
 * Music is either the couple's own song (a file) or a generated music box in one of three moods.
 * Nothing plays until the visitor taps "Open" (browsers require a gesture).
 */
type Mood = { bpm: number; root: number; scale: number[]; chords: number[][]; bright: number };
const MOODS: Record<'steppe' | 'night' | 'rain', Mood> = {
  // D major pentatonic, open and windy
  steppe: { bpm: 64, root: 62, scale: [0, 2, 4, 7, 9], chords: [[0, 7, 16], [-3, 4, 12], [-5, 2, 11], [-3, 4, 9]], bright: 1 },
  // A minor pentatonic, slow and starry
  night: { bpm: 54, root: 57, scale: [0, 3, 5, 7, 10], chords: [[0, 7, 15], [-4, 3, 12], [3, 10, 19], [-2, 5, 14]], bright: 0.7 },
  // F lydian, soft piano in the rain
  rain: { bpm: 70, root: 65, scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 4, 11, 16], [4, 7, 14, 19], [-3, 0, 7, 12], [-5, 2, 9, 14]], bright: 0.85 }
};
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

class StoryAudio {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private music!: GainNode;
  private noise!: AudioBuffer;
  private el: HTMLAudioElement | null = null;
  private timer: number | null = null;
  private nextNote = 0;
  private step = 0;
  private mood: Mood | null = null;
  muted = false;
  playing = false;
  private listeners = new Set<() => void>();

  subscribe(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private emit() { this.listeners.forEach(f => f()); }

  /** Call from the "Open" tap. */
  start(music?: Music) {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(this.master);
    const verb = ctx.createConvolver(); verb.buffer = this.impulse(3.2, 2.6);
    const wet = ctx.createGain(); wet.gain.value = 0.42; verb.connect(wet); wet.connect(comp);
    this.sfx = ctx.createGain(); this.sfx.gain.value = 0.75; this.sfx.connect(comp); this.sfx.connect(verb);
    this.music = ctx.createGain(); this.music.gain.value = 0; this.music.connect(comp); this.music.connect(verb);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) { this.ctx.suspend(); this.el?.pause(); } else if (!this.muted) { this.ctx.resume(); this.el?.play().catch(() => {}); } });

    if (music && 'src' in music) {
      const el = new Audio(music.src); el.loop = true; el.crossOrigin = 'anonymous'; el.preload = 'auto';
      ctx.createMediaElementSource(el).connect(this.music);
      this.el = el; el.play().catch(() => {});
    } else if (music && 'generative' in music) {
      this.mood = MOODS[music.generative];
      this.nextNote = ctx.currentTime + 1.2;
      this.timer = window.setInterval(() => this.schedule(), 90);
    }
    this.music.gain.setTargetAtTime(this.el ? 0.8 : 0.55, ctx.currentTime + 0.8, 1.6);
    this.playing = !!music;
    this.emit();
  }

  toggleMute() {
    if (!this.ctx) return;
    this.muted = !this.muted;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, t, 0.12);
    if (this.el) { if (this.muted) this.el.pause(); else this.el.play().catch(() => {}); }
    this.emit();
  }

  private impulse(sec: number, decay: number) {
    const ctx = this.ctx!; const len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }

  private tone(freq: number, when: number, vel: number, decay: number, out: AudioNode, type: OscillatorType = 'sine', attack = 0.004) {
    const ctx = this.ctx!; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel, when + attack); g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    o.connect(g); g.connect(out); o.start(when); o.stop(when + decay + 0.05);
  }

  /** A small bell: inharmonic partials, long tail. */
  bell(freq: number, when = 0, vel = 0.12, out?: AudioNode) {
    if (!this.ctx) return; const t = when || this.ctx.currentTime; const o = out ?? this.sfx;
    [[1, 1, 2.6], [2.76, 0.42, 1.4], [5.4, 0.2, 0.7], [8.93, 0.08, 0.35]].forEach(([m, a, d]) => { if (freq * m < 18000) this.tone(freq * m, t, vel * a, d, o); });
  }

  /** A music-box tine. */
  private tine(freq: number, when: number, vel: number) {
    const b = this.mood?.bright ?? 1;
    this.tone(freq, when, vel, 2.2, this.music, 'sine');
    this.tone(freq * 2, when, vel * 0.18 * b, 0.9, this.music, 'sine');
    this.tone(freq * 5.2, when, vel * 0.05 * b, 0.18, this.music, 'sine');
  }

  private pad(freqs: number[], when: number, dur: number) {
    const ctx = this.ctx!; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.3; lp.connect(this.music);
    freqs.forEach((f, i) => {
      [-4, 4].forEach(cents => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = i === 0 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = cents;
        g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.028, when + dur * 0.35); g.gain.linearRampToValueAtTime(0, when + dur * 1.08);
        o.connect(g); g.connect(lp); o.start(when); o.stop(when + dur * 1.1);
      });
    });
  }

  private schedule() {
    const ctx = this.ctx; const m = this.mood; if (!ctx || !m) return;
    const eighth = 60 / m.bpm / 2;
    while (this.nextNote < ctx.currentTime + 0.4) {
      const bar = Math.floor(this.step / 8); const inBar = this.step % 8;
      const chord = m.chords[bar % m.chords.length];
      if (inBar === 0) this.pad(chord.map(n => hz(m.root - 12 + n)), this.nextNote, eighth * 8);
      // Melody: a gentle random walk on the scale, more notes on strong beats, rests to breathe
      const strong = inBar % 2 === 0;
      if (Math.random() < (strong ? 0.72 : 0.32)) {
        const pool = inBar === 0 ? chord.map(n => n + 12) : m.scale.flatMap(s => [s + 12, s + 24]);
        const n = pool[Math.floor(Math.random() * pool.length)];
        this.tine(hz(m.root + n), this.nextNote + (Math.random() - 0.5) * 0.02, strong ? 0.09 : 0.055);
      }
      this.nextNote += eighth; this.step++;
    }
  }

  private noiseBurst(when: number, dur: number, freq: number, q: number, vel: number, type: BiquadFilterType = 'bandpass', sweepTo?: number) {
    const ctx = this.ctx!; const s = ctx.createBufferSource(); s.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, when); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, when + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel, when + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(when, Math.random()); s.stop(when + dur + 0.05);
  }

  /** Wax seal breaking: a low thump, a crack, then a chord. */
  seal() {
    if (!this.ctx) return; const t = this.ctx.currentTime; const ctx = this.ctx;
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.3);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.45);
    this.noiseBurst(t + 0.01, 0.08, 2400, 0.8, 0.35, 'highpass');
    [0, 4, 7, 12].forEach((n, i) => this.bell(hz(74 + n), t + 0.35 + i * 0.09, 0.07));
  }
  whoosh() { if (this.ctx) this.noiseBurst(this.ctx.currentTime, 1.1, 300, 1.4, 0.18, 'bandpass', 2600); }
  paper() { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 7; i++) this.noiseBurst(t + i * 0.05 + Math.random() * 0.03, 0.07, 3000 + Math.random() * 3000, 1.2, 0.09 + Math.random() * 0.05); }
  tick() { if (this.ctx) this.noiseBurst(this.ctx.currentTime, 0.05, 1800, 2, 0.12); }
  chime(i = 0) { const sc = [0, 2, 4, 7, 9, 12, 14, 16]; this.bell(hz(79 + sc[Math.abs(i) % sc.length]), 0, 0.08); }
  sparkle() { if (!this.ctx) return; const t = this.ctx.currentTime; [0, 4, 7, 11, 14, 19].forEach((n, i) => this.bell(hz(84 + n), t + i * 0.07, 0.05)); }
  /** a rising arpeggio and a held chord, for the answer moment */
  fanfare() { if (!this.ctx) return; const t = this.ctx.currentTime; [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => this.bell(hz(72 + n), t + i * 0.09, 0.09)); [0, 4, 7, 12].forEach(n => this.bell(hz(60 + n), t + 0.75, 0.06)); }
}

export const audio = new StoryAudio();
