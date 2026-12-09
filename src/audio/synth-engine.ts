/**
 * Retro Engine Synth - 8-bit style engine sounds
 * Replaces procedural engine with nostalgic waveform-based sounds
 */

export interface RetroEngineConfig {
  waveform: 'sine' | 'square' | 'sawtooth' | 'triangle';
  baseFrequency: number;
  freqPerGear: number;
  volume: number;
  detune: number;
  filterFreq: number;
  filterQ: number;
}

export const RETRO_ENGINE_CONFIG: RetroEngineConfig = {
  waveform: 'sawtooth',
  baseFrequency: 55, // A1 = 55Hz
  freqPerGear: 440 / 5, // Each gear spans one octave roughly
  volume: 0.3,
  detune: 0,
  filterFreq: 2000,
  filterQ: 2,
} as const;

/**
 * Retro-style engine sound generator
 */
export class RetroEngineSynth {
  private audioContext: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private gainNode: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private currentGear = 0;
  private currentSpeedKmh = 0;

  constructor(private config: RetroEngineConfig = RETRO_ENGINE_CONFIG) {}

  /**
   * Initialize audio context and nodes
   */
  private initAudio(): void {
    if (this.audioContext) return;

    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

    // Create oscillator for engine tone
    this.oscillator = this.audioContext.createOscillator();
    this.oscillator.type = this.config.waveform;

    // Create filter for "engine body"
    this.filter = this.audioContext.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = this.config.filterFreq;
    this.filter.Q.value = this.config.filterQ;

    // Create gain for engine volume
    this.gainNode = this.audioContext.createGain();
    this.gainNode.gain.value = this.config.volume;

    // Master gain
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 1.0;

    // Connect chain: oscillator -> filter -> gain -> master -> destination
    this.oscillator.connect(this.filter);
    this.filter.connect(this.gainNode);
    this.gainNode.connect(this.masterGain);
    this.masterGain.connect(this.audioContext.destination);
  }

  /**
   * Start engine sound
   */
  start(): void {
    if (this.isPlaying) return;
    this.initAudio();

    if (this.audioContext && this.oscillator) {
      // Start oscillator
      this.oscillator.start(0);
      this.isPlaying = true;
    }
  }

  /**
   * Stop engine sound
   */
  stop(): void {
    if (!this.isPlaying || !this.oscillator) return;

    this.oscillator.stop(0);
    this.oscillator = null;
    this.isPlaying = false;
  }

  /**
   * Update engine based on speed and gear
   */
  update(speedKmh: number, gear: number, rpm: number): void {
    if (!this.isPlaying || !this.oscillator || !this.filter || !this.gainNode || !this.audioContext) return;

    this.currentSpeedKmh = speedKmh;
    this.currentGear = gear;

    // Calculate frequency based on gear and RPM
    // Higher gear = higher base frequency
    const baseFreq = this.config.baseFrequency * Math.pow(2, gear / 5);
    const rpmFreq = baseFreq * (1 + rpm * 1.5);

    // Smooth frequency transition
    const targetFreq = Math.min(rpmFreq, this.audioContext.sampleRate / 2);
    this.oscillator.frequency.setTargetAtTime(targetFreq, this.audioContext.currentTime, 0.1);

    // Adjust filter frequency based on RPM (more open at high RPM)
    const filterFreq = this.config.filterFreq + rpm * 1500;
    this.filter.frequency.setTargetAtTime(filterFreq, this.audioContext.currentTime, 0.15);

    // Volume based on throttle (speed)
    const throttleVolume = Math.min(1.0, speedKmh / 255) * this.config.volume;
    this.gainNode.gain.setTargetAtTime(throttleVolume, this.audioContext.currentTime, 0.1);
  }

  /**
   * Play gear shift sound
   */
  playGearShift(up: boolean = true): void {
    if (!this.audioContext) this.initAudio();
    if (!this.audioContext) return;

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'square';
    osc.frequency.value = up ? 880 : 440; // A5 for up, A4 for down
    gain.gain.value = 0.15;

    osc.connect(gain);
    gain.connect(this.masterGain!);

    const now = this.audioContext.currentTime;
    osc.start(now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.stop(now + 0.2);
  }

  /**
   * Play collision sound
   */
  playCollision(intensity: number = 1.0): void {
    if (!this.audioContext) this.initAudio();
    if (!this.audioContext) return;

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'square';
    osc.frequency.value = 150 + Math.random() * 100;
    gain.gain.value = 0.2 * intensity;

    osc.connect(gain);
    gain.connect(this.masterGain!);

    const now = this.audioContext.currentTime;
    osc.start(now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.stop(now + 0.3);
  }

  /**
   * Play pass sound (passing a car)
   */
  playPass(): void {
    if (!this.audioContext) this.initAudio();
    if (!this.audioContext) return;

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.value = 1200;
    gain.gain.value = 0.12;

    osc.connect(gain);
    gain.connect(this.masterGain!);

    const now = this.audioContext.currentTime;
    osc.start(now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.stop(now + 0.1);
  }

  /**
   * Play countdown beep
   */
  playCountdown(step: number): void {
    if (!this.audioContext) this.initAudio();
    if (!this.audioContext) return;

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.value = step === 0 ? 880 : 660; // High for GO, mid for 3-2-1
    gain.gain.value = 0.2;

    osc.connect(gain);
    gain.connect(this.masterGain!);

    const now = this.audioContext.currentTime;
    osc.start(now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.stop(now + 0.2);
  }

  /**
   * Play low time warning
   */
  playLowTime(): void {
    if (!this.audioContext) this.initAudio();
    if (!this.audioContext) return;

    // Play a sequence of urgent beeps
    for (let i = 0; i < 3; i++) {
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();

      osc.type = 'square';
      osc.frequency.value = 1000;
      gain.gain.value = 0.15;

      osc.connect(gain);
      gain.connect(this.masterGain!);

      const now = this.audioContext.currentTime + i * 0.15;
      osc.start(now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.stop(now + 0.12);
    }
  }

  /**
   * Set master volume
   */
  setVolume(volume: number): void {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * Check if audio is initialized and playing
   */
  get playing(): boolean {
    return this.isPlaying;
  }

  /**
   * Dispose resources
   */
  dispose(): void {
    this.stop();
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.oscillator = null;
    this.filter = null;
    this.gainNode = null;
    this.masterGain = null;
  }
}

// Singleton instance
let retroEngineInstance: RetroEngineSynth | null = null;

export function getRetroEngine(): RetroEngineSynth {
  if (!retroEngineInstance) {
    retroEngineInstance = new RetroEngineSynth();
  }
  return retroEngineInstance;
}
