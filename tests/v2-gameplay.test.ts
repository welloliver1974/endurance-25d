/**
 * Tests for V2 gameplay mechanics
 */

import { calculateDrift, calculateSpeedBonus, checkDynamicAchievements, applySpeedModeToDrift } from '@/game/v2-gameplay';
import type { InputState, DriftState, SpeedBonusState, AchievementProgress } from '@/game/v2-gameplay';

describe('V2 Gameplay Mechanics', () => {
  const mockInput: InputState = { steer: 0.5, throttle: 1, brake: 0 };

  const initialDriftState: DriftState = {
    isDrifting: false,
    driftTimer: 0,
    driftScore: 0,
    lastDriftDirection: 0,
  };

  const initialSpeedBonusState: SpeedBonusState = {
    lastSpeedBonus: 0,
    consecutiveHighSpeed: 0,
  };

  const initialAchievementProgress: AchievementProgress = {
    driftMaster: 0,
    speedDemon: 0,
    nightRunner: false,
    cleanRacer: 0,
    laneMaster: 0,
  };

  describe('calculateDrift', () => {
    it('should not drift below speed threshold', () => {
      const result = calculateDrift(
        mockInput,
        0, 0, 50, // 50 km/h - below 80 threshold
        false, false,
        initialDriftState
      );
      expect(result.isDrifting).toBe(false);
      expect(result.driftScore).toBe(0);
    });

    it('should not drift on ice', () => {
      const result = calculateDrift(
        mockInput,
        2, 0.5, 100,
        false, true, // onIce = true
        initialDriftState
      );
      expect(result.isDrifting).toBe(false);
    });

    it('should not drift offroad', () => {
      const result = calculateDrift(
        mockInput,
        5, 0.5, 100,
        true, false, // offroad = true
        initialDriftState
      );
      expect(result.isDrifting).toBe(false);
    });

    it('should start drift with sufficient turn and lean', () => {
      const result = calculateDrift(
        { steer: 0.6, throttle: 1, brake: 0 }, // strong turn
        2, 0, 100, // 2m off center
        false, false,
        initialDriftState
      );
      // After 1 frame (1/60s), should be drifting
      expect(result.isDrifting).toBe(true);
      expect(result.driftTimer).toBeGreaterThan(0);
    });

    it('should accumulate drift score over time', () => {
      let state = initialDriftState;
      // Simulate 1 second of drifting (60 frames)
      for (let i = 0; i < 60; i++) {
        state = calculateDrift(
          { steer: 0.6, throttle: 1, brake: 0 },
          2, 0, 100,
          false, false,
          state
        );
      }
      expect(state.driftScore).toBeGreaterThan(10);
    });

    it('should reward direction change', () => {
      let state = initialDriftState;
      // Drift right for 30 frames
      for (let i = 0; i < 30; i++) {
        state = calculateDrift(
          { steer: 0.6, throttle: 1, brake: 0 },
          2, 0, 100, false, false, state
        );
      }
      const scoreAfterRight = state.driftScore;

      // Drift left for 30 frames
      for (let i = 0; i < 30; i++) {
        state = calculateDrift(
          { steer: -0.6, throttle: 1, brake: 0 },
          -2, 0, 100, false, false, state
        );
      }
      // Should have bonus for direction change
      expect(state.driftScore).toBeGreaterThan(scoreAfterRight + 10);
    });

    it('should end drift when conditions not met', () => {
      let state = initialDriftState;
      // Start drift
      for (let i = 0; i < 30; i++) {
        state = calculateDrift(
          { steer: 0.6, throttle: 1, brake: 0 },
          2, 0, 100, false, false, state
        );
      }
      expect(state.isDrifting).toBe(true);

      // Stop turning
      state = calculateDrift(
        { steer: 0, throttle: 1, brake: 0 },
        0, 0, 100, false, false, state
      );
      expect(state.isDrifting).toBe(false);
      expect(state.driftTimer).toBe(0);
    });
  });

  describe('calculateSpeedBonus', () => {
    it('should give no bonus below 160 km/h', () => {
      const { score, newState } = calculateSpeedBonus(100, 100, initialSpeedBonusState);
      expect(score).toBe(100);
    });

    it('should give 10% bonus at 160-199 km/h', () => {
      const { score } = calculateSpeedBonus(180, 100, initialSpeedBonusState);
      expect(score).toBe(110); // 100 + 10%
    });

    it('should give 25% bonus at 200-239 km/h', () => {
      const { score } = calculateSpeedBonus(220, 100, initialSpeedBonusState);
      expect(score).toBe(125); // 100 + 25%
    });

    it('should give 50% bonus at 240+ km/h', () => {
      const { score, newState } = calculateSpeedBonus(240, 100, initialSpeedBonusState);
      expect(score).toBe(150); // 100 + 50%
      expect(newState.consecutiveHighSpeed).toBeGreaterThan(0);
    });

    it('should track consecutive high speed', () => {
      let state = initialSpeedBonusState;
      for (let i = 0; i < 70; i++) { // >1 second at 60Hz
        const result = calculateSpeedBonus(250, 100, state);
        state = result.newState;
      }
      expect(state.consecutiveHighSpeed).toBeGreaterThan(60);
      expect(state.lastSpeedBonus).toBe(250);
    });
  });

  describe('checkDynamicAchievements', () => {
    it('should award DRIFT_MASTER at 5 drifts', () => {
      const progress: AchievementProgress = {
        ...initialAchievementProgress,
        driftMaster: 4, // 4 already
      };

      const driftState: DriftState = {
        isDrifting: false,
        driftTimer: 0,
        driftScore: 500, // 5 * 100
        lastDriftDirection: 0,
      };

      const { newProgress, newAchievements } = checkDynamicAchievements(
        progress,
        [],
        driftState,
        100, // speed
        0, // collisions
        1, // day
        'day',
        'campaign'
      );

      expect(newAchievements).toContain('DRIFT_MASTER');
      expect(newProgress.driftMaster).toBe(5);
    });

    it('should award SPEED_DEMON at 3x 240kmh', () => {
      const progress: AchievementProgress = {
        ...initialAchievementProgress,
        speedDemon: 2,
      };

      const driftState: DriftState = {
        isDrifting: false,
        driftTimer: 0,
        driftScore: 0,
        lastDriftDirection: 0,
      };

      const { newProgress, newAchievements } = checkDynamicAchievements(
        progress,
        [],
        driftState,
        240, // speed
        0, // collisions
        3, // day
        'day',
        'campaign'
      );

      expect(newAchievements).toContain('SPEED_DEMON');
      expect(newProgress.speedDemon).toBe(3);
    });

    it('should award NIGHT_RUNNER on day 5 night clear', () => {
      const progress = { ...initialAchievementProgress };
      const driftState: DriftState = {
        isDrifting: false,
        driftTimer: 0,
        driftScore: 0,
        lastDriftDirection: 0,
      };

      const { newProgress, newAchievements } = checkDynamicAchievements(
        progress,
        [{ type: 'day_clear' as const }], // day clear event
        driftState,
        100, // speed
        0, // collisions
        5, // day 5
        'night', // night phase
        'campaign'
      );

      expect(newAchievements).toContain('NIGHT_RUNNER');
      expect(newProgress.nightRunner).toBe(true);
    });

    it('should award CLEAN_RACER after 3 clean days', () => {
      const progress: AchievementProgress = {
        ...initialAchievementProgress,
        cleanRacer: 2,
      };
      const driftState: DriftState = {
        isDrifting: false,
        driftTimer: 0,
        driftScore: 0,
        lastDriftDirection: 0,
      };

      const { newProgress, newAchievements } = checkDynamicAchievements(
        progress,
        [{ type: 'day_clear' as const }],
        driftState,
        100,
        0, // no collisions
        2,
        'day',
        'campaign'
      );

      expect(newAchievements).toContain('CLEAN_RACER');
      expect(newProgress.cleanRacer).toBe(3);
    });

    it('should not award CLEAN_RACER with collisions', () => {
      const progress = { ...initialAchievementProgress };
      const driftState: DriftState = {
        isDrifting: false,
        driftTimer: 0,
        driftScore: 0,
        lastDriftDirection: 0,
      };

      const { newProgress, newAchievements } = checkDynamicAchievements(
        progress,
        [{ type: 'day_clear' as const }],
        driftState,
        100,
        2, // 2 collisions
        1,
        'day',
        'campaign'
      );

      expect(newAchievements).not.toContain('CLEAN_RACER');
      expect(newProgress.cleanRacer).toBe(0);
    });
  });

  describe('applySpeedModeToDrift', () => {
    it('should reduce drift score in hold mode with no throttle', () => {
      const driftState: DriftState = {
        isDrifting: true,
        driftTimer: 1,
        driftScore: 100,
        lastDriftDirection: 1,
      };

      const result = applySpeedModeToDrift(driftState, 'hold', 0);
      expect(result.driftScore).toBeLessThan(100);
      expect(result.driftScore).toBeCloseTo(95, 0); // 100 * 0.95
    });

    it('should not modify drift in coast mode', () => {
      const driftState: DriftState = {
        isDrifting: true,
        driftTimer: 1,
        driftScore: 100,
        lastDriftDirection: 1,
      };

      const result = applySpeedModeToDrift(driftState, 'coast', 0);
      expect(result.driftScore).toBe(100);
    });

    it('should not modify drift in hold mode with throttle', () => {
      const driftState: DriftState = {
        isDrifting: true,
        driftTimer: 1,
        driftScore: 100,
        lastDriftDirection: 1,
      };

      const result = applySpeedModeToDrift(driftState, 'hold', 0.5);
      expect(result.driftScore).toBe(100);
    });
  });
});