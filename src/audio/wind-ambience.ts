/**
 * Wind Ambience System - Environmental audio for weather effects
 * Adds immersive wind sounds for snow, fog, and storm conditions
 */

export interface WindAmbienceConfig {
  // Base parameters
  baseVolume: number;
  windSpeed: number;
  gustFrequency: number;
  gustIntensity: number;

  // Day-specific configurations
  dayConfigs: {
    [day: number]: {
      enabled: boolean;
      intensity: number; // 0-1
      pitch: number;     // frequency multiplier
      color: 'cold' | 'storm' | 'gentle' | 'urban';
    };
  };
}

export const WIND_AMBIENCE_CONFIG: WindAmbienceConfig = {
  baseVolume: 0.15,
  windSpeed: 0.5,
  gustFrequency: 0.3,
  gustIntensity: 0.4,
  dayConfigs: {
    1: { enabled: false, intensity: 0, pitch: 1, color: 'gentle' }, // Clear day
    2: { enabled: true, intensity: 0.3, pitch: 1.1, color: 'gentle' }, // Fog
    3: { enabled: true, intensity: 0.7, pitch: 0.8, color: 'cold' }, // Snow
    4: { enabled: true, intensity: 0.4, pitch: 1.2, color: 'urban' }, // Neon city fog
    5: { enabled: true, intensity: 0.9, pitch: 0.7, color: 'storm' }, // Snowstorm
  },
} as const;

/**
 * Wind ambience generator using filtered noise
 */
export class WindAmbience {
  private audioContext: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private gainNode: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private currentDay = 1;
  private config: WindAmbienceConfig;

  constructor(config: WindAmbienceConfig = WIND_AMBIENCE_CONFIG) {
    this.config = config;
  }

  /**
   * Initialize audio context and generate wind noise
   */
  private async initAudio(): Promise<void> {
    if (this.audioContext) return;

    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

    // Generate white noise buffer
    const bufferSize = this.audioContext.sampleRate * 2; // 2 seconds
    this.noiseBuffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = this.noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    // Create filter for wind color
    this.filter = this.audioContext.createBiquadFilter();
    this.filter.type = 'bandpass';

    // Gain for wind volume
    this.gainNode = this.audioContext.createGain();

    // Master gain
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = this.config.baseVolume;

    // Connect: noise -> filter -> gain -> master -> destination
    this.filter.connect(this.gainNode);
    this.gainNode.connect(this.masterGain);
    this.masterGain.connect(this.audioContext.destination);
  }

  /**
   * Start wind ambience
   */
  async start(day: number = 1): Promise<void> {
    if (this.isPlaying) return;

    await this.initAudio();
    this.currentDay = day;

    const dayConfig = this.config.dayConfigs[day];
    if (!dayConfig?.enabled) return;

    if (!this.audioContext || !this.noiseBuffer || !this.filter || !this.gainNode) return;

    // Create new source for looping noise
    this.source = this.audioContext.createBufferSource();
    this.source.buffer = this.noiseBuffer;
    this.source.loop = true;

    // Set filter based on day color
    this.setWindColor(dayConfig.color);

    // Set volume based on day intensity
    const targetVolume = this.config.baseVolume * dayConfig.intensity;
    this.gainNode.gain.value = targetVolume;

    // Connect and start
    this.source.connect(this.filter);
    this.source.start(0);
    this.isPlaying = true;

    // Start gust automation
    this.scheduleGusts(dayConfig);
  }

  /**
   * Stop wind ambience
   */
  stop(): void {
    if (!this.isPlaying || !this.source) return;

    this.source.stop(0);
    this.source.disconnect();
    this.source = null;
    this.isPlaying = false;
  }

  /**
   * Update for new day
   */
  async setDay(day: number): Promise<void> {
    const wasPlaying = this.isPlaying;
    if (wasPlaying) this.stop();
    if (this.config.dayConfigs[day]?.enabled) {
      await this.start(day);
    }
  }

  /**
   * Set wind color (filter parameters)
   */
  private setWindColor(color: 'cold' | 'storm' | 'gentle' | 'urban'): void {
    if (!this.filter) return;

    const configs = {
      cold: { freq: 300, Q: 3 },      // Low, hollow wind
      storm: { freq: 180, Q: 2 },     // Deep, rumbling
      gentle: { freq: 600, Q: 2 },    // Light, breezy
      urban: { freq: 450, Q: 2.5 },   // City tunnel effect
    };

    const cfg = configs[color];
    this.filter.frequency.value = cfg.freq;
    this.filter.Q.value = cfg.Q;
  }

  /**
   * Schedule random gusts for realism
   */
  private scheduleGusts(dayConfig: WindAmbienceConfig['dayConfigs'][number]): void {
    if (!this.audioContext || !this.gainNode || !dayConfig) return;

    const scheduleNext = () => {
      if (!this.isPlaying) return;

      const delay = (1 / this.config.gustFrequency) * (0.5 + Math.random());
      const gustTime = this.audioContext!.currentTime + delay;
      const intensity = this.config.gustIntensity * dayConfig.intensity * (0.7 + Math.random() * 0.6);

      this.gainNode!.gain.setTargetAtTime(
        this.config.baseVolume * dayConfig.intensity * (1 + intensity),
        gustTime,
        0.1
      );
      this.gainNode!.gain.setTargetAtTime(
        this.config.baseVolume * dayConfig.intensity,
        gustTime + 0.5 + Math.random() * 0.5,
        0.3
      );

      setTimeout(scheduleNext, delay * 1000);
    };

    scheduleNext();
  }

  /**
   * Update volume
   */
  setVolume(volume: number): void {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, volume));
    }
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
    this.noiseBuffer = null;
    this.filter = null;
    this.gainNode = null;
    this.masterGain = null;
  }
}

// Singleton instance
let windAmbienceInstance: WindAmbience | null = null;

export function getWindAmbience(): WindAmbience {
  if (!windAmbienceInstance) {
    windAmbienceInstance = new WindAmbience();
  }
  return windAmbienceInstance;
}
