/**
 * Synthesized supernatural Web Audio engine for CARI KAMI.
 *
 * NOTE: Original Malay whisper audio recording ("Jangan lupakan kami...")
 * was not provided in the workspace. When available, place the audio file
 * in /public/audio/whisper.mp3 and play it inside `playOpeningWhisper()`.
 */

class GhostAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private humGain: GainNode | null = null;
  private humOscA: OscillatorNode | null = null;
  private humOscB: OscillatorNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
    // Pre-warm speechSynthesis inside the user click gesture for iPhone Safari compatibility
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
      } catch {
        // Ignore browser speech errors
      }
    }
  }

  public speakLine(text: string, opts?: { rate?: number; pitch?: number; volume?: number }): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ms-MY';
      utter.rate = opts?.rate ?? 0.78;
      utter.pitch = opts?.pitch ?? 0.56;
      utter.volume = opts?.volume ?? 0.48;
      const voices = window.speechSynthesis.getVoices();
      const malayVoice = voices.find(
        (v) => v.lang.toLowerCase().startsWith('ms') || v.lang.toLowerCase().startsWith('id')
      );
      if (malayVoice) utter.voice = malayVoice;
      window.speechSynthesis.speak(utter);
    } catch {
      // Silent fallback if speech synthesis is blocked
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.humGain && this.ctx) {
      this.humGain.gain.setTargetAtTime(muted ? 0 : 0.045, this.ctx.currentTime, 0.12);
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech errors
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startAmbience(): void {
    if (this.humOscA) {
      if (this.humGain && this.ctx) {
        this.humGain.gain.setTargetAtTime(this.muted ? 0 : 0.045, this.ctx.currentTime, 0.25);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    // Refrigerator compressor hum
    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.value = 54;

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.value = 108.5;

    const oscBGain = ctx.createGain();
    oscBGain.gain.value = 0.45;

    // Cold air hiss
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.18;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 460;
    noiseFilter.Q.value = 1.6;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.35;

    oscA.connect(filter);
    oscB.connect(oscBGain);
    oscBGain.connect(filter);
    filter.connect(gain);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(gain);

    gain.connect(ctx.destination);

    oscA.start();
    oscB.start();
    noise.start();

    gain.gain.setTargetAtTime(this.muted ? 0 : 0.045, ctx.currentTime, 0.45);

    this.humGain = gain;
    this.humOscA = oscA;
    this.humOscB = oscB;
    this.noiseNode = noise;
  }

  public stopAmbience(): void {
    try {
      this.humOscA?.stop();
      this.humOscB?.stop();
      this.noiseNode?.stop();
    } catch {
      // Ignore already stopped oscillators
    }
    this.humOscA = null;
    this.humOscB = null;
    this.noiseNode = null;
    this.humGain = null;
  }

  public playOpeningWhisper(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (ctx) {
      // Atmospheric breathy whisper swell
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 2.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const out = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        out[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620, now);
      filter.frequency.exponentialRampToValueAtTime(1450, now + 0.9);
      filter.frequency.exponentialRampToValueAtTime(520, now + 2.1);
      filter.Q.value = 3.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.65);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.15);

      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    }

    // Attempt subtle Malay whisper via browser speech synthesis if available
    this.speakLine('Jangan lupakan kami', { rate: 0.72, pitch: 0.55, volume: 0.52 });
  }

  public playScannerBoot(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.45);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playRadarPing(signalStrength = 0.35): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, signalStrength));
    const freq = 520 + clamped * 680;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.03 + clamped * 0.04, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playFreshCollect(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  public playRottenHaunt(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Creepy detuned low sting
    [92, 98.5, 138].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, now + 0.42);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    });

    // Short static glitch burst
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const ng = ctx.createGain();
    ng.gain.value = 0.09;
    noise.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
  }

  public playVictory(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i < 3 ? 'triangle' : 'sine';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }
}

export const ghostAudio = new GhostAudioEngine();

export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore devices that block vibration
    }
  }
}
