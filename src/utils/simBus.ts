import type { GameMode, GameStatus, Phase, WeatherKind } from '../game/types';
import { DAY_PHASE_DAY_END, DAY_PHASE_SUNSET_END } from '../game/constants';

export function phaseFor(progress: number): Phase {
  if (progress < DAY_PHASE_DAY_END) return 'day';
  if (progress < DAY_PHASE_SUNSET_END) return 'sunset';
  return 'night';
}

/** 0 = pleno dia, 1 = pôr do sol, 2 = noite. Usado para interpolar a paleta. */
export function lightFor(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= DAY_PHASE_DAY_END) return 0;
  if (p >= DAY_PHASE_SUNSET_END) return 2;
  return ((p - DAY_PHASE_DAY_END) / (DAY_PHASE_SUNSET_END - DAY_PHASE_DAY_END)) * 2;
}

/**
 * High-frequency simulation state. Written by the engine, read by R3F
 * components and by the HUD's requestAnimationFrame loop.
 * Never mirrored into React state at 60 Hz.
 */
export interface SimBus {
  status: GameStatus;
  mode: GameMode;
  day: number;
  phase: Phase;
  weather: WeatherKind;
  speedKmh: number;
  playerX: number;
  playerVelX: number;
  curve: number;
  distance: number;
  progress: number;
  light: number;
  fog: number;
  snow: number;
  offroad: boolean;
  onIce: boolean;
  timeLeft: number;
  timeTotal: number;
  carsPassed: number;
  carsTarget: number;
  score: number;
  gear: number;
  rpm: number;
  countdown: number;
  lowTime: boolean;
  city: boolean;
  paused: boolean;
  shake: number;
  collision: number;
  startedAt: number;

  // V2 additions
  driftScore: number;
  isDrifting: boolean;
  newAchievements: string[];
  topSpeed: number;
}

export const sim: SimBus = {
  status: 'loading',
  mode: 'campaign',
  day: 1,
  phase: 'day',
  weather: 'clear',
  speedKmh: 0,
  playerX: 0,
  playerVelX: 0,
  curve: 0,
  distance: 0,
  progress: 0,
  light: 0,
  fog: 0,
  snow: 0,
  offroad: false,
  onIce: false,
  timeLeft: 0,
  timeTotal: 0,
  carsPassed: 0,
  carsTarget: 0,
  score: 0,
  gear: 0,
  rpm: 0,
  countdown: 0,
  lowTime: false,
  city: false,
  paused: false,
  shake: 0,
  collision: 0,
  startedAt: 0,

  // V2 additions
  driftScore: 0,
  isDrifting: false,
  newAchievements: [],
  topSpeed: 0,
};
