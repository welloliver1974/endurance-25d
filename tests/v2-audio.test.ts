/**
 * Tests for V2 audio system
 */

import { RetroEngineSynth, RETRO_ENGINE_CONFIG } from '@/audio/synth-engine';
import { WindAmbience, WIND_AMBIENCE_CONFIG } from '@/audio/wind-ambience';

describe('V2 Audio System', () => {
  describe('RetroEngineSynth Configuration', () => {
    it('should have correct default config', () => {
      expect(RETRO_ENGINE_CONFIG.waveform).toBe('sawtooth');
      expect(RETRO_ENGINE_CONFIG.baseFrequency).toBe(55);
      expect(RETRO_ENGINE_CONFIG.freqPerGear).toBe(88);
      expect(RETRO_ENGINE_CONFIG.volume).toBe(0.3);
    });
  });

  describe('RetroEngineSynth Instance', () => {
    let synth: RetroEngineSynth;

    beforeEach(() => {
      synth = new RetroEngineSynth();
    });

    afterEach(() => {
      synth.dispose();
    });

    it('should create instance without errors', () => {
      expect(synth).toBeInstanceOf(RetroEngineSynth);
      expect(synth.playing).toBe(false);
    });

    it('should start and stop without errors', () => {
      // Note: Actual audio requires browser context
      // These test the method existence and basic flow
      expect(() => synth.start()).not.toThrow();
      expect(() => synth.stop()).not.toThrow();
    });

    it('should update engine parameters', () => {
      expect(() => synth.update(100, 2, 0.5)).not.toThrow();
      expect(() => synth.update(200, 4, 0.8)).not.toThrow();
      expect(() => synth.update(255, 5, 1.0)).not.toThrow();
    });

    it('should play sound effects', () => {
      expect(() => synth.playGearShift(true)).not.toThrow();
      expect(() => synth.playGearShift(false)).not.toThrow();
      expect(() => synth.playCollision(1.0)).not.toThrow();
      expect(() => synth.playPass()).not.toThrow();
      expect(() => synth.playCountdown(3)).not.toThrow();
      expect(() => synth.playCountdown(0)).not.toThrow();
      expect(() => synth.playLowTime()).not.toThrow();
    });

    it('should set volume', () => {
      expect(() => synth.setVolume(0.5)).not.toThrow();
      expect(() => synth.setVolume(1.0)).not.toThrow();
      expect(() => synth.setVolume(0)).not.toThrow();
    });

    it('should dispose cleanly', () => {
      expect(() => synth.dispose()).not.toThrow();
    });
  });

  describe('WindAmbience Configuration', () => {
    it('should have correct day configs', () => {
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[1].enabled).toBe(false);
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[2].enabled).toBe(true);
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[2].intensity).toBe(0.3);
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[3].enabled).toBe(true);
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[3].intensity).toBe(0.7);
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[3].color).toBe('cold');
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[4].enabled).toBe(true);
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[4].color).toBe('urban');
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[5].enabled).toBe(true);
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[5].intensity).toBe(0.9);
      expect(WIND_AMBIENCE_CONFIG.dayConfigs[5].color).toBe('storm');
    });
  });

  describe('WindAmbience Instance', () => {
    let wind: WindAmbience;

    beforeEach(() => {
      wind = new WindAmbience();
    });

    afterEach(() => {
      wind.dispose();
    });

    it('should create instance without errors', () => {
      expect(wind).toBeInstanceOf(WindAmbience);
    });

    it('should start and stop', async () => {
      // Note: Actual audio requires browser context
      // These test the method existence and basic flow
      await expect(wind.start(3)).resolves.not.toThrow();
      wind.stop();
    });

    it('should handle day changes', async () => {
      await expect(wind.setDay(3)).resolves.not.toThrow();
      await expect(wind.setDay(5)).resolves.not.toThrow();
      await expect(wind.setDay(1)).resolves.not.toThrow(); // disabled
    });

    it('should set volume', () => {
      expect(() => wind.setVolume(0.5)).not.toThrow();
    });

    it('should dispose cleanly', () => {
      expect(() => wind.dispose()).not.toThrow();
    });
  });
});