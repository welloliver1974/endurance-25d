/**
 * V2 Gameplay Mechanics - Drift, Speed Bonus, Dynamic Achievements
 * Enhanced mechanics while keeping core Enduro identity
 */

import type { GameEvent, GameEventType, InputState, SpeedMode } from './types';
import { LANE_X } from './constants';
import { sim } from '../utils/simBus';

export interface DriftState {
  isDrifting: boolean;
  driftTimer: number;
  driftScore: number;
  lastDriftDirection: number;
}

export interface SpeedBonusState {
  lastSpeedBonus: number;
  consecutiveHighSpeed: number;
}

export interface AchievementProgress {
  driftMaster: number;      // Drifts completed
  speedDemon: number;       // Times reached 240+ km/h
  nightRunner: boolean;     // Completed campaign at night
  cleanRacer: number;       // Races with 0 collisions
  laneMaster: number;       // Perfect lane changes
}

/**
 * Calculate drift state based on player position and input
 */
export function calculateDrift(
  input: InputState,
  playerX: number,
  playerVelX: number,
  speedKmh: number,
  offroad: boolean,
  onIce: boolean,
  driftState: DriftState
): DriftState {
  const newState = { ...driftState };

  // Can only drift on road, not offroad or ice, at decent speed
  const canDrift = speedKmh > 80 && !offroad && !onIce;

  // Calculate distance from lane center
  const lane = Math.round((playerX + 2.7) / 2.7); // -2.7, 0, 2.7 => 0, 1, 2
  const laneCenter = LANE_X[Math.max(0, Math.min(2, lane))];
  const distanceFromCenter = Math.abs(playerX - laneCenter);

  // Drift threshold: 1.3m from center for > 0.5s while turning
  const isTurning = Math.abs(input.steer) > 0.4;
  const isLeaning = distanceFromCenter > 1.3;

  if (canDrift && isTurning && isLeaning) {
    newState.driftTimer += 1/60; // Fixed 60Hz step
    newState.isDrifting = true;

    // Determine drift direction
    const driftDir = input.steer > 0 ? 1 : -1;
    if (driftDir !== newState.lastDriftDirection && newState.lastDriftDirection !== 0) {
      // Changed direction = new drift
      newState.driftScore += 10;
    }
    newState.lastDriftDirection = driftDir;

    // Score accumulates while drifting
    if (newState.driftTimer > 0.5) {
      newState.driftScore += Math.min(50, newState.driftTimer * 20);
    }
  } else {
    // End drift
    if (newState.isDrifting) {
      newState.isDrifting = false;
      newState.driftTimer = 0;
      newState.lastDriftDirection = 0;
    }
  }

  return newState;
}

/**
 * Calculate speed bonus based on current speed
 */
export function calculateSpeedBonus(
  speedKmh: number,
  baseScore: number,
  speedBonusState: SpeedBonusState
): { score: number; newState: SpeedBonusState } {
  const newState = { ...speedBonusState };
  let bonus = 0;

  // Speed bonus tiers
  if (speedKmh >= 240) {
    bonus = baseScore * 0.5; // 50% bonus at max speed
    newState.consecutiveHighSpeed++;
    if (newState.consecutiveHighSpeed > 60) { // 1 second at max speed
      newState.lastSpeedBonus = speedKmh;
    }
  } else if (speedKmh >= 200) {
    bonus = baseScore * 0.25; // 25% bonus
    newState.consecutiveHighSpeed = Math.max(0, newState.consecutiveHighSpeed - 1);
  } else if (speedKmh >= 160) {
    bonus = baseScore * 0.1; // 10% bonus
    newState.consecutiveHighSpeed = 0;
  } else {
    newState.consecutiveHighSpeed = 0;
  }

  return { score: Math.round(baseScore + bonus), newState };
}

/**
 * Check and award dynamic achievements
 */
export function checkDynamicAchievements(
  progress: AchievementProgress,
  events: GameEvent[],
  driftState: DriftState,
  speedKmh: number,
  collisions: number,
  day: number,
  phase: 'day' | 'sunset' | 'night',
  mode: 'campaign' | 'endless' | 'practice'
): { newProgress: AchievementProgress; newAchievements: string[] } {
  const newProgress = { ...progress };
  const newAchievements: string[] = [];

  // Track drift completions
  if (driftState.driftScore > 0 && driftState.driftScore % 100 < 10) {
    newProgress.driftMaster = Math.floor(driftState.driftScore / 100);
    if (newProgress.driftMaster === 5) {
      newAchievements.push('DRIFT_MASTER');
    }
  }

  // Track speed demon
  if (speedKmh >= 240) {
    newProgress.speedDemon++;
    if (newProgress.speedDemon === 3) {
      newAchievements.push('SPEED_DEMON');
    }
  }

  // Night runner - complete campaign at night
  if (mode === 'campaign' && phase === 'night' && day === 5) {
    // Check if this is a day clear event
    const dayClear = events.find(e => e.type === 'day_clear');
    if (dayClear) {
      newProgress.nightRunner = true;
      newAchievements.push('NIGHT_RUNNER');
    }
  }

  // Clean racer - no collisions in a day
  const dayClear = events.find(e => e.type === 'day_clear');
  if (dayClear && collisions === 0) {
    newProgress.cleanRacer++;
    if (newProgress.cleanRacer === 3) {
      newAchievements.push('CLEAN_RACER');
    }
  }

  return { newProgress, newAchievements };
}

/**
 * Apply speed mode to drift calculation
 */
export function applySpeedModeToDrift(
  driftState: DriftState,
  speedMode: SpeedMode,
  throttle: number
): DriftState {
  if (speedMode === 'inertia' && throttle === 0) {
    // In hold mode with no throttle, reduce drift capability
    return {
      ...driftState,
      driftScore: driftState.driftScore * 0.95,
    };
  }
  return driftState;
}

/**
 * Format achievement for display
 */
export function formatAchievement(achievement: string): { title: string; description: string } {
  const achievements: Record<string, { title: string; description: string }> = {
    DRIFT_MASTER: {
      title: 'Drift Master',
      description: 'Complete 5 extended drifts in a single run',
    },
    SPEED_DEMON: {
      title: 'Speed Demon',
      description: 'Reach 240 km/h three times in one campaign',
    },
    NIGHT_RUNNER: {
      title: 'Night Runner',
      description: 'Complete the entire campaign during night phase',
    },
    CLEAN_RACER: {
      title: 'Clean Racer',
      description: 'Finish 3 days without a single collision',
    },
  };

  return achievements[achievement] || { title: achievement, description: '' };
}
