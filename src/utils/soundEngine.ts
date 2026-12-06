/**
 * Procedural audio — no external files. Unlocked on the first user gesture.
 * All levels are intentionally low; the master bus is the only place that
 * touches destination gain.
 */
export interface ContinuousParams {
  speedKmh: number;
  maxSpeedKmh: number;
  gear: number;
  rpm: number;
  offroad: boolean;
  ice: boolean;
  snow: boolean;
  paused: boolean;
  muted: boolean;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private skidSource: AudioBufferSourceNode | null = null;
  private skidFilter: BiquadFilterNode | null = null;
  private skidGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private initialized = false;
  private muted = false;
  private volume = 0.7;
  private lastGear = 0;

  init(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42 * this.volume;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoise(2);
      this.setupEngine();
      this.setupSkid();
      this.setupWind();
      this.initialized = true;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMaster();
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyMaster();
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  updateContinuous(p: ContinuousParams): void {
    if (!this.initialized || !this.ctx || !this.engineOsc1 || !this.engineOsc2) return;
    const now = this.ctx.currentTime;
    const ratio = Math.max(0, Math.min(1, p.speedKmh / Math.max(1, p.maxSpeedKmh)));

    if (p.paused || p.muted) {
      this.engineGain?.gain.setTargetAtTime(0.001, now, 0.08);
      this.skidGain?.gain.setTargetAtTime(0, now, 0.06);
      this.windGain?.gain.setTargetAtTime(0, now, 0.1);
      return;
    }

    const baseFreq = 44 + p.rpm * 74 + p.gear * 15 + ratio * 24;
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.035);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.035);
    this.engineFilter?.frequency.setTargetAtTime(220 + ratio * 1050 + p.gear * 40, now, 0.06);
    this.engineGain?.gain.setTargetAtTime(0.06 + ratio * 0.15 + (p.offroad ? 0.03 : 0), now, 0.06);

    if (this.skidGain && this.skidFilter) {
      const slipping = (p.offroad || p.ice || p.snow) && p.speedKmh > 30;
      this.skidGain.gain.setTargetAtTime(slipping ? (p.ice ? 0.16 : 0.1) : 0, now, 0.06);
      this.skidFilter.frequency.setTargetAtTime(
        p.ice ? 1350 + ratio * 500 : p.snow ? 900 : 560 + ratio * 240,
        now,
        0.06
      );
    }

    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(ratio > 0.55 ? (ratio - 0.55) * 0.12 : 0, now, 0.15);
    }

    if (p.gear !== this.lastGear) {
      this.lastGear = p.gear;
      this.playGearShift();
    }
  }

  playCollision(intensity = 1): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    const master = this.master as GainNode;
    const now = ctx.currentTime;
    const amt = Math.max(0.2, Math.min(1.4, intensity));

    const thud = ctx.createOscillator();
    const gain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(150 * amt, now);
    thud.frequency.exponentialRampToValueAtTime(36, now + 0.22);
    gain.gain.setValueAtTime(0.5 * amt, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    thud.connect(gain).connect(master);
    thud.start(now);
    thud.stop(now + 0.26);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1100;
      band.Q.value = 1.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.35 * amt, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(band).connect(ng).connect(master);
      noise.start(now);
      noise.stop(now + 0.19);
    }
  }

  playPass(): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.setValueAtTime(820, now + 0.045);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(this.master as GainNode);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playCountdown(step: number): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = step === 0 ? 990 : 520;
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (step === 0 ? 0.3 : 0.16));
    osc.connect(gain).connect(this.master as GainNode);
    osc.start(now);
    osc.stop(now + (step === 0 ? 0.32 : 0.18));
  }

  playLowTime(): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(this.master as GainNode);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playDayClear(): void {
    this.fanfare([523.25, 659.25, 783.99, 1046.5], 0.1, 0.11);
  }

  playTrophy(): void {
    this.fanfare([523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], 0.12, 0.13);
  }

  playUiClick(): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.05);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(this.master as GainNode);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playGearShift(): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.06);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(this.master as GainNode);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  dispose(): void {
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.skidSource?.stop();
      this.windSource?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    } finally {
      this.ctx = null;
      this.master = null;
      this.engineGain = null;
      this.engineFilter = null;
      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this.skidSource = null;
      this.skidFilter = null;
      this.skidGain = null;
      this.windSource = null;
      this.windFilter = null;
      this.windGain = null;
      this.noiseBuffer = null;
      this.initialized = false;
    }
  }

  private fanfare(notes: number[], step: number, level: number): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    const master = this.master as GainNode;
    const start = ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = start + i * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(level, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + step * 1.5);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + step * 1.6);
    });
  }

  private ready(): boolean {
    return Boolean(this.initialized && this.ctx && this.master) && !this.muted;
  }

  private applyMaster(): void {
    if (!this.master || !this.ctx) return;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42 * this.volume, this.ctx.currentTime, 0.04);
  }

  private setupEngine(): void {
    if (!this.ctx || !this.master) return;
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineGain = this.ctx.createGain();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';
    this.engineOsc1.frequency.value = 46;
    this.engineOsc2.frequency.value = 69;
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 240;
    this.engineFilter.Q.value = 2.2;
    this.engineGain.gain.value = 0.05;
    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain).connect(this.master);
    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  private setupSkid(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    this.skidSource = this.ctx.createBufferSource();
    this.skidSource.buffer = this.noiseBuffer;
    this.skidSource.loop = true;
    this.skidFilter = this.ctx.createBiquadFilter();
    this.skidFilter.type = 'bandpass';
    this.skidFilter.frequency.value = 1100;
    this.skidFilter.Q.value = 3;
    this.skidGain = this.ctx.createGain();
    this.skidGain.gain.value = 0;
    this.skidSource.connect(this.skidFilter).connect(this.skidGain).connect(this.master);
    this.skidSource.start();
  }

  private setupWind(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    this.windSource = this.ctx.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 700;
    this.windFilter.Q.value = 0.8;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    this.windSource.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.windSource.start();
  }

  private createNoise(seconds: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
}

export const sound = new SoundEngine();
