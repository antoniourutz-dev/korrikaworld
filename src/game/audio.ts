import { BiomeKind } from './guardians';

const BIOME_PATTERNS: Record<BiomeKind, number[]> = {
  // Bright upbeat synth-pop arpeggio (C major pentatonic)
  tech_city: [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66],
  // Warm cheerful marimba/rhodes groove (F major 7)
  music_city: [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0],
  // Joyful txistu / folk-flute inspired dance rhythm (D major)
  basque_world: [587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33, 440.0],
  // Breezy sunlit kalimba-synth groove (G major)
  eco_city: [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 440.0],
};

export class SoundEffects {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentBiome: BiomeKind = 'tech_city';
  private feverMode = false;
  private duckUntilMs = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    return this.musicEnabled;
  }

  public setMusicFever(active: boolean): void {
    this.feverMode = active;
  }

  public startMusic(biome: BiomeKind): void {
    this.currentBiome = biome;
    if (typeof window === 'undefined') return;
    this.ensureContext();
    if (this.musicTimer !== null) return;
    this.musicStep = 0;
    this.musicTimer = window.setInterval(() => {
      this.playMusicBeat();
    }, 240);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicBeat(): void {
    if (this.muted || !this.musicEnabled) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    const isDucked = nowMs < this.duckUntilMs;
    const pattern = BIOME_PATTERNS[this.currentBiome];
    const idx = this.musicStep % pattern.length;
    this.musicStep++;

    // Gentle upbeat groove with bass pulse on beat 0 & 4
    const baseFreq = pattern[idx] * (this.feverMode ? 1.122 : 1);
    const wave: OscillatorType =
      this.currentBiome === 'tech_city'
        ? 'triangle'
        : this.currentBiome === 'basque_world'
          ? 'sine'
          : 'triangle';
    const vol = (isDucked ? 0.007 : 0.026) * (this.feverMode ? 1.2 : 1);
    this.playToneRaw(baseFreq, baseFreq, 0.17, wave, vol, 0);

    if (idx === 0 || idx === 4) {
      this.playToneRaw(
        baseFreq * 0.5,
        baseFreq * 0.48,
        0.2,
        'sine',
        isDucked ? 0.008 : 0.032,
        0,
      );
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playToneRaw(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freqEnd),
      now + duration,
    );

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak: number = 0.12,
    delay: number = 0,
  ): void {
    const jitter = 1 + (Math.random() - 0.5) * 0.05;
    this.playToneRaw(
      freqStart * jitter,
      freqEnd * jitter,
      duration,
      type,
      gainPeak,
      delay,
    );
  }

  public playLaneShift(): void {
    this.playTone(260, 420, 0.085, 'sine', 0.07);
  }

  public playJump(): void {
    this.playTone(240, 610, 0.16, 'triangle', 0.11);
  }

  public playSlide(): void {
    this.playTone(320, 140, 0.13, 'sine', 0.08);
  }

  public playCoin(streak: number = 0): void {
    const pitchBoost = Math.min(streak, 8) * 35;
    this.playTone(740 + pitchBoost, 1120 + pitchBoost, 0.1, 'sine', 0.09);
  }

  public playPotionPickup(): void {
    this.playTone(440, 660, 0.12, 'triangle', 0.1);
    this.playTone(660, 990, 0.16, 'sine', 0.1, 0.08);
  }

  public playPotionActivate(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.03, 0.18, 'triangle', 0.11, idx * 0.06);
    });
  }

  public playHoverboardActivate(): void {
    this.playTone(220, 880, 0.22, 'sawtooth', 0.08, 0);
    this.playTone(523.25, 1046.5, 0.2, 'triangle', 0.11, 0.08);
  }

  public playHoverboardCrash(): void {
    this.playTone(420, 110, 0.24, 'sawtooth', 0.12, 0);
    this.playTone(680, 320, 0.2, 'triangle', 0.1, 0.04);
  }

  public playMagnetPickup(): void {
    this.playTone(330, 660, 0.15, 'sine', 0.1, 0);
    this.playTone(660, 990, 0.18, 'triangle', 0.1, 0.07);
  }

  public playBoostPad(): void {
    this.playTone(280, 980, 0.24, 'triangle', 0.13, 0);
    this.playTone(440, 1320, 0.2, 'sine', 0.09, 0.05);
  }

  public playFeverIgnite(): void {
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    chord.forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.24, 'triangle', 0.12, i * 0.055);
    });
  }

  public playBossAlert(): void {
    this.playTone(220, 220, 0.14, 'sawtooth', 0.09, 0);
    this.playTone(277.18, 277.18, 0.14, 'sawtooth', 0.09, 0.15);
    this.playTone(329.63, 440, 0.26, 'triangle', 0.12, 0.3);
  }

  public playBossDefeat(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((n, i) => {
      this.playTone(n, n, 0.22, 'triangle', 0.13, i * 0.07);
    });
  }

  public playDistrictShift(): void {
    const swell = [392.0, 493.88, 587.33, 783.99];
    swell.forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.28, 'sine', 0.09, i * 0.06);
    });
  }

  public playCorrectGate(): void {
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.13, 0);
    this.playTone(659.25, 659.25, 0.11, 'triangle', 0.13, 0.07);
    this.playTone(783.99, 1046.5, 0.22, 'sine', 0.14, 0.14);
  }

  public playWrongGate(): void {
    this.playTone(220, 145, 0.18, 'sawtooth', 0.09, 0);
    this.playTone(155, 110, 0.22, 'sawtooth', 0.09, 0.12);
  }

  public playObstacleHit(): void {
    this.playTone(170, 62, 0.2, 'sawtooth', 0.12);
  }

  public playSmash(): void {
    this.playTone(310, 120, 0.13, 'square', 0.09);
    this.playTone(540, 820, 0.12, 'triangle', 0.08, 0.04);
  }

  public playGameOver(): void {
    this.playTone(392, 349.23, 0.2, 'triangle', 0.12, 0);
    this.playTone(329.63, 293.66, 0.22, 'triangle', 0.12, 0.18);
    this.playTone(261.63, 196, 0.36, 'sine', 0.12, 0.36);
  }

  public playMusicalNote(freqHz: number): void {
    this.duckUntilMs = performance.now() + 1400;
    this.playToneRaw(freqHz, freqHz, 0.32, 'triangle', 0.13, 0);
    this.playToneRaw(freqHz * 2, freqHz * 2, 0.2, 'sine', 0.045, 0.02);
  }

  public playMelodyCue(freqs: number[]): void {
    this.duckUntilMs = performance.now() + Math.max(1800, freqs.length * 260 + 800);
    freqs.forEach((f, idx) => {
      this.playToneRaw(f, f, 0.24, 'triangle', 0.13, idx * 0.2);
      this.playToneRaw(f * 2, f * 2, 0.15, 'sine', 0.04, idx * 0.2 + 0.01);
    });
  }

  public playRampBoost(): void {
    this.playTone(320, 740, 0.18, 'triangle', 0.1);
  }

  public playSideBump(): void {
    this.playTone(190, 95, 0.14, 'square', 0.09, 0);
    this.playTone(130, 72, 0.12, 'triangle', 0.1, 0.03);
  }

  public playShieldPickup(): void {
    this.playTone(523.25, 783.99, 0.15, 'sine', 0.11, 0);
    this.playTone(783.99, 1046.5, 0.2, 'triangle', 0.11, 0.07);
  }

  public playCrateOpen(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.04, 0.18, 'triangle', 0.11, idx * 0.055);
    });
  }

  public playMissionComplete(): void {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.2, 'triangle', 0.11, idx * 0.075);
    });
  }

  public playMultiplier2xPickup(): void {
    this.playTone(587.33, 880, 0.14, 'triangle', 0.11, 0);
    this.playTone(880, 1318.5, 0.18, 'sine', 0.12, 0.06);
  }

  public playPhaseAdvance(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.2, 'triangle', 0.12, idx * 0.065);
    });
  }

  public playWorldPortalTransition(): void {
    const swell = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    swell.forEach((n, idx) => {
      this.playTone(n, n * 1.03, 0.26, 'triangle', 0.12, idx * 0.06);
    });
  }
}
