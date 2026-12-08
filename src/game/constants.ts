// Tuning constants — keep in sync with PLAN_V1_MESTRE (section 3.6).
export const FIXED_DT = 1 / 60;
export const MAX_SUBSTEPS = 4;

export const MAX_SPEED_KMH = 255;
export const ACCEL_KMH_S = 105;
export const BRAKE_KMH_S = 145;
export const COAST_DRAG_KMH_S = 34;
export const ROLLING_START_KMH = 110;
export const OFFROAD_MAX_FACTOR = 0.64;
export const OFFROAD_GRIP = 0.55;
export const SNOW_GRIP = 0.78;
export const ICE_GRIP = 0.42;

export const ROAD_HALF_WIDTH = 5.0;
export const LANE_X = [-2.7, 0, 2.7] as const;
export const PLAYER_HALF_WIDTH = 0.9;
export const OPPONENT_HALF_WIDTH = 1.0;
export const CAR_HALF_LENGTH = 2.0;

/** Outer edge of the painted shoulder, where the guardrail stands. */
export const GUARDRAIL_EDGE = ROAD_HALF_WIDTH + 1.15;
/** Lateral limit for the car centre: the rail minus the car's collision half width. */
export const GUARDRAIL_LIMIT = GUARDRAIL_EDGE - PLAYER_HALF_WIDTH;
/** Speed kept after scraping the guardrail. */
export const GUARDRAIL_SCRAPE_KEEP = 0.985;
/** Minimum seconds between two scrape penalties. */
export const GUARDRAIL_SCRAPE_COOLDOWN = 0.45;

export const STEER_RATE = 9.2;
export const CENTRIFUGAL_FORCE = 1.2;
/** Stiffness of the hands-off lane assist (higher pulls back to the lane faster). */
export const LANE_ASSIST = 2.6;
/** Damping of the hands-off lane assist, to stop the car overshooting the lane. */
export const LANE_ASSIST_DAMP = 1.0;
/** Steering magnitude below which the lane assist takes over. */
export const STEER_DEADZONE = 0.06;
export const CURVE_STRENGTH = 28;
export const SEGMENT_LENGTH = 2;
export const SEGMENT_COUNT = 100;
export const DRAW_DISTANCE = SEGMENT_LENGTH * SEGMENT_COUNT;
export const SEGMENT_OVERLAP = 0.1;

export const TRAFFIC_POOL = 40;
/** 4,0 m de carro + 6,5 m de folga: o trânsito lento precisa de ar entre carros. */
export const MIN_SPACING = 10.5;
export const NOMINAL_PLAYER_SPEED = 240;
/** Fallback quando um dia não declara margem própria. */
export const RATE_MARGIN = 1.12;
export const SPAWN_MARGIN = 12;

/** Distância limpa à frente do jogador na largada. */
export const INITIAL_CLEAR_RUN = 40;
/** Nunca três carros lado a lado: no máximo 2 faixas dentro desta janela. */
export const LANE_WINDOW = 6;
/** Pelo menos uma faixa livre a cada 20 m. */
export const OPEN_LANE_WINDOW = 20;
/** Troca de faixa só acontece longe do jogador. */
export const LANE_CHANGE_MIN_AHEAD = 45;
export const LANE_CHANGE_MIN_BEHIND = 20;

export const COLLISION_COOLDOWN = 0.85;
export const SIDE_COLLISION_KEEP = 0.86;
/** How long the player is knocked back after a rear-end (throttle cannot cancel it). */
export const KNOCKBACK_TIME = 0.7;
/** Player speed after a rear-end, as a fraction of the slower car's speed. */
export const KNOCKBACK_SPEED_FACTOR = 0.55;

export const PLAYER_SPRITE_SIZE = 2.6;
export const OPPONENT_SPRITE_SIZE = 2.2;

export const GEAR_RANGES = [0, 45, 90, 140, 195, MAX_SPEED_KMH] as const;

export const DAY_PHASE_DAY_END = 0.42;
export const DAY_PHASE_SUNSET_END = 0.58;

export const LOW_TIME_SECONDS = 10;
export const TROPHY_BONUS = 5000;
export const DAY_CLEAR_BONUS = 500;
export const PASS_SCORE = 10;

export const STORAGE_KEY = 'endurance_25d_v1';
