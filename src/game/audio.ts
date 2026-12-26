// Web Audio API synthesizer for Santa Clock – Raja Saab Edition
// No external audio files required; respects user sound/music preferences.

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private snowSource: AudioBufferSourceNode | null = null;
  private snowGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private noteIndex = 0;
  private bridgeTickTimer = 0;

  private soundEnabled = true;
  private musicEnabled = true;
  private unlocked = false;
  private drivingActive = false;

  // Festive royal Christmas celesta melody (MIDI-like note frequencies)
  private readonly melody: Array<{ f: number; b?: number; d: number }> = [
    // Jingle-inspired winter waltz motif (original warm arrangement)
    { f: 659.25, b: 261.63, d: 0.34 }, // E5 / C4
    { f: 783.99, d: 0.34 }, // G5
    { f: 1046.5, b: 329.63, d: 0.34 }, // C6 / E4
    { f: 987.77, d: 0.34 }, // B5
    { f: 880.0, b: 220.0, d: 0.34 }, // A5 / A3
    { f: 783.99, d: 0.34 }, // G5
    { f: 659.25, b: 293.66, d: 0.68 }, // E5 / D4

    { f: 698.46, b: 293.66, d: 0.34 }, // F5 / D4
    { f: 880.0, d: 0.34 }, // A5
    { f: 987.77, b: 349.23, d: 0.34 }, // B5 / F4
    { f: 880.0, d: 0.34 }, // A5
    { f: 783.99, b: 246.94, d: 0.34 }, // G5 / B3
    { f: 659.25, d: 0.34 }, // E5
    { f: 587.33, b: 196.0, d: 0.68 }, // D5 / G3

    { f: 659.25, b: 261.63, d: 0.34 }, // E5 / C4
    { f: 783.99, d: 0.34 }, // G5
    { f: 1046.5, b: 392.0, d: 0.34 }, // C6 / G4
    { f: 1174.66, d: 0.34 }, // D6
    { f: 1046.5, b: 349.23, d: 0.34 }, // C6 / F4
    { f: 880.0, d: 0.34 }, // A5
    { f: 783.99, b: 329.63, d: 0.68 }, // G5 / E4

    { f: 880.0, b: 293.66, d: 0.34 }, // A5 / D4
    { f: 698.46, d: 0.34 }, // F5
    { f: 783.99, b: 196.0, d: 0.34 }, // G5 / G3
    { f: 659.25, d: 0.34 }, // E5
    { f: 587.33, b: 246.94, d: 0.34 }, // D5 / B3
    { f: 523.25, b: 261.63, d: 1.02 }, // C5 / C4
  ];

  public configure(soundEnabled: boolean, musicEnabled: boolean): void {
    this.soundEnabled = soundEnabled;
    this.musicEnabled = musicEnabled;
    this.syncGains();
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = 0.85;
      this.musicGain.gain.value = 0.22;
      this.sfxGain.gain.value = 0.65;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.initSnowAmbience();
      this.initEngineSound();
      this.startMusicLoop();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.syncGains();
  }

  private syncGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.soundEnabled ? 0.85 : 0.0, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.soundEnabled && this.musicEnabled ? 0.22 : 0.0, now, 0.08);
    if (this.snowGain) {
      this.snowGain.gain.setTargetAtTime(
        this.soundEnabled ? (this.drivingActive ? 0.045 : 0.025) : 0.0,
        now,
        0.15
      );
    }
    if (this.engineGain && (!this.soundEnabled || !this.drivingActive)) {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.08);
    }
  }

  private initSnowAmbience(): void {
    if (!this.ctx || !this.sfxGain) return;
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.02 * white) / 1.02;
      last = data[i];
      data[i] *= 2.5;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.6;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start();

    this.snowSource = src;
    this.snowGain = gain;
  }

  private initEngineSound(): void {
    if (!this.ctx || !this.sfxGain) return;

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 54;

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 108;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start();
    osc2.start();

    this.engineOsc = osc1;
    this.engineOsc2 = osc2;
    this.engineGain = gain;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    const playStep = () => {
      const step = this.melody[this.noteIndex % this.melody.length];
      this.noteIndex++;
      if (this.ctx && this.musicGain && this.soundEnabled && this.musicEnabled && this.unlocked) {
        this.playBellNote(step.f, step.d * 1.6, 0.36);
        if (step.b) {
          this.playWarmPadNote(step.b, step.d * 2.2, 0.2);
        }
      }
      this.musicTimer = window.setTimeout(playStep, step.d * 1000);
    };
    playStep();
  }

  private playBellNote(freq: number, duration: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(volume * 0.16, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.02);
    overtone.stop(now + duration + 0.02);
  }

  private playWarmPadNote(freq: number, duration: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.value = 650;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public setDrivingState(active: boolean): void {
    this.drivingActive = active;
    this.syncGains();
  }

  public updateEngine(speedNorm: number, boosting: boolean, onBridge: boolean, dt: number): void {
    if (!this.ctx || !this.engineOsc || !this.engineOsc2 || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (!this.soundEnabled || !this.drivingActive) {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.08);
      return;
    }

    const clamped = Math.min(1.5, Math.abs(speedNorm));
    const baseFreq = 52 + clamped * 68 + (boosting ? 32 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.032 + clamped * 0.045 + (boosting ? 0.02 : 0), now, 0.06);

    if (onBridge && clamped > 0.14) {
      this.bridgeTickTimer += dt * (1 + clamped * 2.1);
      if (this.bridgeTickTimer > 0.28) {
        this.bridgeTickTimer = 0;
        this.playWoodTick();
      }
    }
  }

  private playWoodTick(): void {
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.055);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playClick(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playHorn(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    // Playful royal sleigh brass horn (two cheerful bursts)
    const bursts = [
      { t: 0, freqs: [349.23, 440.0, 523.25], d: 0.14 },
      { t: 0.17, freqs: [392.0, 493.88, 587.33], d: 0.28 },
    ];
    for (const burst of bursts) {
      for (const f of burst.freqs) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + burst.t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now + burst.t);
        gain.gain.setValueAtTime(0.001, now + burst.t);
        gain.gain.linearRampToValueAtTime(0.11, now + burst.t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + burst.t + burst.d);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + burst.t);
        osc.stop(now + burst.t + burst.d + 0.03);
      }
    }
  }

  public playBoost(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playBump(): void {
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playStarCollect(): void {
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const notes = [880, 1174.66, 1567.98];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(0.18, now + i * 0.055 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.32);
    });
  }

  public playStageAdvance(): void {
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.16, now + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.48);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.5);
    });
  }

  public playGiftDelivery(): void {
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.095);
      gain.gain.setValueAtTime(0.001, now + i * 0.095);
      gain.gain.linearRampToValueAtTime(0.22, now + i * 0.095 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.095 + 0.72);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.095);
      osc.stop(now + i * 0.095 + 0.75);
    });
  }

  public playLevelComplete(): void {
    if (!this.ctx || !this.sfxGain || !this.soundEnabled) return;
    const chord = [
      { t: 0, n: [523.25, 659.25, 783.99], d: 0.25 },
      { t: 0.22, n: [587.33, 739.99, 880.0], d: 0.25 },
      { t: 0.44, n: [659.25, 783.99, 1046.5], d: 0.85 },
      { t: 0.7, n: [1046.5, 1318.51, 1567.98], d: 1.0 },
    ];
    const now = this.ctx.currentTime;
    for (const step of chord) {
      for (const freq of step.n) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + step.t);
        gain.gain.setValueAtTime(0.001, now + step.t);
        gain.gain.linearRampToValueAtTime(0.14, now + step.t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + step.t + step.d);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + step.t);
        osc.stop(now + step.t + step.d + 0.04);
      }
    }
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    this.snowSource?.stop();
    this.engineOsc?.stop();
    this.engineOsc2?.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const gameAudio = new GameAudioEngine();
