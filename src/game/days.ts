import {
  DRAW_DISTANCE,
  INITIAL_CLEAR_RUN,
  MIN_SPACING,
  NOMINAL_PLAYER_SPEED,
  TRAFFIC_POOL,
} from './constants';
import type { DayConfig, GameMode } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface BaseDay {
  min: number;
  max: number;
  ice: number;
  fog: boolean;
  snow: boolean;
  fogIntensity: number;
  snowIntensity: number;
  fogWindow: [number, number];
  fogDuration: [number, number];
  snowWindow: [number, number];
  snowDuration: [number, number];
  city: boolean;
  margin: number;
  laneChanges: number;
}

const BASE: Record<number, BaseDay> = {
  1: {
    min: 30,
    max: 55,
    ice: 0,
    fog: true,
    snow: false,
    fogIntensity: 0.35,
    snowIntensity: 0,
    fogWindow: [0.06, 0.34],
    fogDuration: [8, 12],
    snowWindow: [0, 0],
    snowDuration: [0, 0],
    city: false,
    margin: 1.15,
    laneChanges: 0,
  },
  2: {
    min: 35,
    max: 60,
    ice: 2,
    fog: true,
    snow: false,
    fogIntensity: 0.55,
    snowIntensity: 0,
    fogWindow: [0.05, 0.5],
    fogDuration: [10, 15],
    snowWindow: [0, 0],
    snowDuration: [0, 0],
    city: false,
    margin: 1.08,
    laneChanges: 0,
  },
  3: {
    min: 35,
    max: 65,
    ice: 2,
    fog: false,
    snow: true,
    fogIntensity: 0,
    snowIntensity: 0.85,
    fogWindow: [0, 0],
    fogDuration: [0, 0],
    snowWindow: [0.2, 0.55],
    snowDuration: [12, 20],
    city: false,
    margin: 1.08,
    laneChanges: 0.1,
  },
  4: {
    min: 40,
    max: 70,
    ice: 3,
    fog: true,
    snow: false,
    fogIntensity: 0.9,
    snowIntensity: 0,
    fogWindow: [0.42, 0.7],
    fogDuration: [15, 20],
    snowWindow: [0, 0],
    snowDuration: [0, 0],
    city: true,
    margin: 1.06,
    laneChanges: 0.22,
  },
  5: {
    min: 35,
    max: 65,
    ice: 3,
    fog: true,
    snow: true,
    fogIntensity: 0.9,
    snowIntensity: 0.9,
    fogWindow: [0.5, 0.75],
    fogDuration: [15, 20],
    snowWindow: [0.05, 0.3],
    snowDuration: [12, 20],
    city: false,
    margin: 1.06,
    laneChanges: 0.15,
  },
};

export function computeDayConfig(day: number, mode: GameMode = 'campaign'): DayConfig {
  const campaignDay = clamp(day, 1, 5);
  const base = BASE[campaignDay];
  const extra = Math.max(0, day - 5);

  // Infinito/campanha usam a mesma curva; dias extras ficam progressivamente
  // mais rápidos, mas a densidade já está no piso de espaçamento.
  const trafficMinKmh = Math.min(120, base.min + extra * 2);
  const trafficMaxKmh = Math.min(155, base.max + extra * 2);
  const avgTrafficKmh = (trafficMinKmh + trafficMaxKmh) / 2;

  const target = campaignDay === 1 ? 150 : 220;
  const duration = campaignDay === 1 ? 85 : 90;
  const requiredRate = target / duration;
  const rateMargin = base.margin;
  const targetRate = requiredRate * rateMargin;
  const closingNominal = (NOMINAL_PLAYER_SPEED - avgTrafficKmh) / 3.6;
  const spacing = clamp(closingNominal / targetRate, MIN_SPACING, 60);
  const spawnInterval = spacing / closingNominal;
  const effectiveRate = closingNominal / spacing;
  const visibleTarget = clamp(
    Math.ceil((DRAW_DISTANCE - 12) / spacing),
    8,
    TRAFFIC_POOL - 6
  );
  const viability =
    (255 - avgTrafficKmh) / 3.6 / MIN_SPACING >= requiredRate;

  const endless = mode === 'endless' || extra > 0;
  return {
    day,
    target,
    duration,
    trafficMinKmh,
    trafficMaxKmh,
    avgTrafficKmh,
    spacing,
    requiredRate,
    spawnInterval,
    effectiveRate,
    visibleTarget,
    rateMargin,
    laneChangeChance: Math.min(0.3, base.laneChanges + extra * 0.01),
    initialClearRun: INITIAL_CLEAR_RUN,
    iceCount: base.ice,
    fogEnabled: base.fog,
    snowEnabled: base.snow,
    fogIntensity: base.fogIntensity,
    snowIntensity: base.snowIntensity,
    fogWindow: base.fogWindow,
    fogDuration: base.fogDuration,
    snowWindow: endless ? [0.08, 0.45] : base.snowWindow,
    snowDuration: base.snowDuration,
    city: campaignDay === 4 && !endless,
    viability,
  };
}

export const CAMPAIGN_DAYS = 5;
export const TRAFFIC_COUNT = TRAFFIC_POOL;
