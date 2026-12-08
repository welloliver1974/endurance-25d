export type GameStatus =
  | 'loading'
  | 'title'
  | 'how_to_play'
  | 'countdown'
  | 'playing'
  | 'paused'
  | 'day_clear'
  | 'game_over'
  | 'trophy';

export type GameMode = 'campaign' | 'endless' | 'practice';
export type Phase = 'day' | 'sunset' | 'night';
export type WeatherKind = 'clear' | 'snow' | 'fog';
export type ControlScheme = 'buttons' | 'drag';
export type KeyScheme = 'wasd' | 'arrows' | 'hybrid';
/** 'coast' slows the car when no pedal is held; 'hold' keeps the current speed. */
export type SpeedMode = 'coast' | 'hold';
export type GraphicsQuality = 'high' | 'low';

export interface InputState {
  steer: number;
  throttle: number;
  brake: number;
}

export interface TrafficCar {
  active: boolean;
  lane: number;
  x: number;
  distanceAhead: number;
  speed: number;
  baseSpeed: number;
  color: number;
  counted: boolean;
  visible: number;
  laneTimer: number;
  changing: boolean;
  signal: number;
  targetLane: number;
  spawnFlash: number;
  /** Seconds left in the post-impact swerve (0 = driving normally). */
  hitTime: number;
  /** -1 pushes the car left, +1 pushes it right. */
  hitDir: number;
}

export interface IcePatch {
  active: boolean;
  x: number;
  width: number;
  length: number;
  distanceAhead: number;
}

export type GameEventType =
  | 'countdown'
  | 'go'
  | 'pass'
  | 'collision'
  | 'scrape'
  | 'offroad_start'
  | 'offroad_end'
  | 'low_time'
  | 'gear_shift'
  | 'day_clear'
  | 'time_up'
  | 'trophy';

export interface GameEvent {
  type: GameEventType;
  value?: number;
}

export interface DayConfig {
  day: number;
  target: number;
  duration: number;
  trafficMinKmh: number;
  trafficMaxKmh: number;
  avgTrafficKmh: number;
  spacing: number;
  requiredRate: number;
  spawnInterval: number;
  effectiveRate: number;
  visibleTarget: number;
  rateMargin: number;
  laneChangeChance: number;
  initialClearRun: number;
  iceCount: number;
  fogEnabled: boolean;
  snowEnabled: boolean;
  fogIntensity: number;
  snowIntensity: number;
  fogWindow: [number, number];
  fogDuration: [number, number];
  snowWindow: [number, number];
  snowDuration: [number, number];
  city: boolean;
  viability: boolean;
}

export interface HudSnapshot {
  status: GameStatus;
  day: number;
  phase: Phase;
  weather: WeatherKind;
  carsPassed: number;
  carsTarget: number;
  speedKmh: number;
  gear: number;
  score: number;
  timeLeft: number;
  timeTotal: number;
  lowTime: boolean;
  progress: number;
  timeProgress: number;
  frozen: boolean;
}

export interface DayResult {
  day: number;
  carsPassed: number;
  carsTarget: number;
  score: number;
  collisions: number;
  timeLeft: number;
  clean: boolean;
  endless: boolean;
}

export interface WeatherEvent {
  kind: 'fog' | 'snow';
  start: number;
  end: number;
  intensity: number;
}
