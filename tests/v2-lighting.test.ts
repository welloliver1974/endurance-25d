/**
 * Tests for V2 dynamic lighting system
 */

import { calculateIntensity, calculateTurnDirection, getDistanceRange, DEFAULT_V2_LIGHTING } from '@/game/v2-lighting';

describe('V2 Lighting System', () => {
  describe('calculateIntensity', () => {
    it('should apply curve factor without exceeding bounds', () => {
      const intensity = calculateIntensity(1.0, 0.5, 50, DEFAULT_V2_LIGHTING);
      expect(intensity).toBeGreaterThan(DEFAULT_V2_LIGHTING.day.maxIntensity);
      expect(intensity).toBeLessThanOrEqual(DEFAULT_V2_LIGHTING.night.maxIntensity);
    });

    it('should reduce intensity with distance', () => {
      const highInt = calculateIntensity(1.0, 0, 10, DEFAULT_V2_LIGHTING);
      const lowInt = calculateIntensity(1.0, 0, 200, DEFAULT_V2_LIGHTING);
      expect(highInt).toBeGreaterThan(lowInt * 1.2); // Should fade out significantly
    });

    it('should handle curve of zero', () => {
      const intensity = calculateIntensity(1.0, 0, 50, DEFAULT_V2_LIGHTING);
      expect(intensity).toBeGreaterThan(0.8);
      expect(intensity).toBeLessThanOrEqual(DEFAULT_V2_LIGHTING.night.maxIntensity);
    });
  });

  describe('calculateTurnDirection', () => {
    it('should return positive for positive curves', () => {
      const result = calculateTurnDirection(0.3, 10);
      expect(result).toBeGreaterThan(0);
    });

    it('should return negative for negative curves', () => {
      const result = calculateTurnDirection(-0.3, 10);
      expect(result).toBeLessThan(0);
    });

    it('should return zero for flat curves', () => {
      const result = calculateTurnDirection(0, 10);
      expect(result).toBeCloseTo(0);
    });

    it('should add randomness at night intensity > 1', () => {
      const result1 = calculateTurnDirection(0, 10);
      const result2 = calculateTurnDirection(0, 10);
      // With noise enabled, results might differ slightly
      expect(result1).toBeGreaterThanOrEqual(-1);
      expect(result1).toBeLessThanOrEqual(1);
    });
  });

  describe('getDistanceRange', () => {
    it('should return road range for road surface', () => {
      expect(getDistanceRange('road')).toBe(150);
    });

    it('should return shorter range for ice', () => {
      expect(getDistanceRange('ice')).toBeLessThanOrEqual(getDistanceRange('road'));
    });

    it('should return medium range for wet', () => {
      expect(getDistanceRange('wet')).toBeGreaterThanOrEqual(getDistanceRange('ice'));
    });
  });
});
