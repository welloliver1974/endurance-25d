import {
  ACCEL_KMH_S,
  BRAKE_KMH_S,
  CENTRIFUGAL_FORCE,
  COAST_DRAG_KMH_S,
  COLLISION_COOLDOWN,
  DAY_CLEAR_BONUS,
  FIXED_DT,
  GEAR_RANGES,
  GUARDRAIL_LIMIT,
  GUARDRAIL_SCRAPE_COOLDOWN,
  GUARDRAIL_SCRAPE_KEEP,
  ICE_GRIP,
  KNOCKBACK_SPEED_FACTOR,
  KNOCKBACK_TIME,
  LANE_ASSIST,
  LANE_ASSIST_DAMP,
  LANE_X,
  LOW_TIME_SECONDS,
  MAX_SPEED_KMH,
  MAX_SUBSTEPS,
  OFFROAD_GRIP,
  OFFROAD_MAX_FACTOR,
  PASS_SCORE,
  ROAD_HALF_WIDTH,
  ROLLING_START_KMH,
  SIDE_COLLISION_KEEP,
  SNOW_GRIP,
  STEER_DEADZONE,
  STEER_RATE,
  TROPHY_BONUS,
} from './constants';
import { CAMPAIGN_DAYS, computeDayConfig } from './days';
import { hashSeed, mulberry32 } from './random';
import { TrafficDirector } from './traffic';
import { createWeatherPlan, weatherAt } from './weather';
import { phaseFor, lightFor, sim } from '../utils/simBus';
import { calculateDrift, calculateSpeedBonus, checkDynamicAchievements, applySpeedModeToDrift, type DriftState, type SpeedBonusState, type AchievementProgress } from './v2-gameplay';
import type {
  DayConfig,
  DayResult,
  GameEvent,
  GameMode,
  GameStatus,
  HudSnapshot,
  IcePatch,
  InputState,
  Phase,
  SpeedMode,
  WeatherEvent,
  WeatherKind,
  TrafficCar,
} from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function gearFor(speedKmh: number): number {
  let gear = 0;
  for (let i = 0; i < GEAR_RANGES.length - 1; i++) {
    if (speedKmh >= GEAR_RANGES[i]) gear = i;
  }
  return gear;
}

function rpmFor(speedKmh: number, gear: number): number {
  const lo = GEAR_RANGES[gear];
  const hi = GEAR_RANGES[Math.min(gear + 1, GEAR_RANGES.length - 1)];
  if (hi <= lo) return 0;
  return clamp((speedKmh - lo) / (hi - lo), 0, 1);
}

export interface StartOptions {
  mode: GameMode;
  day?: number;
  seed: number;
  keepScore?: boolean;
}

/**
 * Pure, deterministic race simulation. No Three.js, no React, no DOM.
 * Phase order per fixed step: clock → road/ice → physics → traffic → rules.
 */
export class EnduranceEngine {
  status: GameStatus = 'loading';
  mode: GameMode = 'campaign';
  day = 1;
  config: DayConfig = computeDayConfig(1);
  timeLeft = 0;
  carsPassed = 0;
  score = 0;
  collisions = 0;
  speedKmh = 0;
  gear = 0;
  rpm = 0;
  playerX = 0;
  playerVelX = 0;
  curve = 0;
  curveTarget = 0;
  curveTimer = 0;
  distance = 0;
  countdown = 0;
  cleanDay = true;
  topSpeed = 0;
  seed = 1;
  campaignSeed = 1;
  speedMode: SpeedMode = 'inertia';
  /** Seconds left of the post-impact knockback (throttle cannot cancel it). */
  knockbackTime = 0;
  ice: IcePatch[] = [];
  weather: WeatherEvent[] = [];
  readonly traffic = new TrafficDirector();

  private accumulator = 0;
  private collisionCooldown = 0;
  private railCooldown = 0;
  private knockbackSpeed = 0;
  private rng: () => number = mulberry32(1);
  private events: GameEvent[] = [];
  private lowTimeSecond = 0;
  private lastCountdown = 4;
  private fogLevel = 0;
  private snowLevel = 0;
  private fogActive = false;
  private snowActive = false;
  private onIce = false;
  private offroad = false;

  // V2 Gameplay mechanics
  private driftState: DriftState = {
    isDrifting: false,
    driftTimer: 0,
    driftScore: 0,
    lastDriftDirection: 0,
  };
  private speedBonusState: SpeedBonusState = {
    lastSpeedBonus: 0,
    consecutiveHighSpeed: 0,
  };
  private achievementProgress: AchievementProgress = {
    driftMaster: 0,
    speedDemon: 0,
    nightRunner: false,
    cleanRacer: 0,
    laneMaster: 0,
  };
  private newAchievements: string[] = [];

  start(options: StartOptions): void {
    this.mode = options.mode;
    this.day = options.day ?? 1;
    this.campaignSeed = options.seed;
    this.seed = hashSeed(options.seed, this.day * 1000);
    if (!options.keepScore) this.score = 0;
    this.beginDay();
  }

  retryDay(): void {
    this.score = 0;
    this.beginDay();
  }

  /**
   * 'inertia' keeps the current speed when no pedal is held (freewheel);
   * 'coast' lets the car slow down until a pedal is used again.
   */
  setSpeedMode(mode: SpeedMode): void {
    this.speedMode = mode;
  }

  /** Static golden-hour diorama behind the title screen. */
  showcase(day = 1): void {
    this.mode = 'practice';
    this.day = Math.max(1, Math.min(5, Math.round(day)));
    this.config = computeDayConfig(this.day);
    this.timeLeft = this.config.duration * 0.54;
    this.carsPassed = 0;
    this.collisions = 0;
    this.score = 0;
    this.cleanDay = true;
    this.playerX = 0;
    this.playerVelX = 0;
    this.speedKmh = 0;
    this.knockbackTime = 0;
    this.knockbackSpeed = 0;
    this.gear = 0;
    this.rpm = 0;
    this.curve = this.config.city ? 0.35 : 0.22;
    this.curveTarget = this.curve;
    this.distance = 0;
    this.accumulator = 0;
    this.fogLevel = this.config.fogIntensity;
    this.snowLevel = this.config.snowIntensity;
    this.fogActive = this.config.fogEnabled;
    this.snowActive = this.config.snowEnabled;
    this.onIce = false;
    this.offroad = false;
    this.ice = [];
    this.seed = hashSeed(12345, this.day * 1000);
    this.rng = mulberry32(this.seed);
    this.traffic.reset(this.config, mulberry32(hashSeed(this.seed, 7)));
    this.weather = [];
    this.events = [];
    this.status = 'title';
    this.syncSim();
    sim.status = 'title';
    sim.speedKmh = 0;
  }

  nextDay(): void {
    this.day += 1;
    this.seed = hashSeed(this.campaignSeed, this.day * 1000);
    this.beginDay();
  }

  private beginDay(): void {
    this.config = computeDayConfig(this.day, this.mode);
    this.timeLeft = this.config.duration;
    this.carsPassed = 0;
    this.collisions = 0;
    this.cleanDay = true;
    this.playerX = 0;
    this.playerVelX = 0;
    this.speedKmh = ROLLING_START_KMH;
    this.curve = 0;
    this.curveTarget = 0;
    this.curveTimer = 2.5;
    this.distance = 0;
    this.accumulator = 0;
    this.collisionCooldown = 0;
    this.railCooldown = 0;
    this.knockbackTime = 0;
    this.knockbackSpeed = 0;
    this.lowTimeSecond = 0;
    this.topSpeed = ROLLING_START_KMH;
    this.lastCountdown = 4;
    this.fogLevel = 0;
    this.snowLevel = 0;
    this.fogActive = false;
    this.snowActive = false;
    this.onIce = false;
    this.gear = gearFor(this.speedKmh);
    this.rpm = rpmFor(this.speedKmh, this.gear);
    this.events = [];

    this.rng = mulberry32(this.seed);
    this.traffic.reset(this.config, mulberry32(hashSeed(this.seed, 7)));
    this.weather = createWeatherPlan(this.config, this.rng);
    this.spawnIce();

    this.countdown = 3;
    this.status = 'countdown';
    this.syncSim();
  }

  private spawnIce(): void {
    this.ice = [];
    for (let i = 0; i < this.config.iceCount; i++) {
      this.ice.push({
        active: true,
        x: this.rng() * 6.4 - 3.2,
        width: 2.6,
        length: 12,
        distanceAhead: 70 + i * 48 + this.rng() * 24,
      });
    }
  }

  pause(): void {
    if (this.status === 'playing') this.status = 'paused';
  }

  resume(): void {
    if (this.status === 'paused') this.status = 'playing';
  }

  update(dt: number, input: InputState): void {
    if (this.status === 'countdown') {
      this.countdown -= dt;
      const shown = Math.max(0, Math.ceil(this.countdown));
      if (shown > 0 && shown !== this.lastCountdown) {
        this.lastCountdown = shown;
        this.push({ type: 'countdown', value: shown });
      }
      if (this.countdown <= 0) {
        this.countdown = 0;
        this.status = 'playing';
        this.push({ type: 'go' });
      }
      this.syncSim();
      return;
    }

    if (this.status !== 'playing') {
      this.syncSim();
      return;
    }

    this.accumulator += Math.min(dt, 0.25);
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
      this.step(FIXED_DT, input);
      this.accumulator -= FIXED_DT;
      steps += 1;
      if (this.status !== 'playing') break;
    }
    if (steps === MAX_SUBSTEPS) this.accumulator = 0;
    this.syncSim();
  }

  private step(dt: number, input: InputState): void {
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.status = 'game_over';
      this.push({ type: 'time_up' });
      return;
    }

    if (this.timeLeft < LOW_TIME_SECONDS) {
      const second = Math.ceil(this.timeLeft);
      if (second !== this.lowTimeSecond) {
        this.lowTimeSecond = second;
        this.push({ type: 'low_time', value: second });
      }
    }

    // Road curve (deterministic, every 3–6 s).
    this.curveTimer -= dt;
    if (this.curveTimer <= 0) {
      this.curveTarget = this.rng() * 2.6 - 1.3;
      this.curveTimer = 3 + this.rng() * 3;
    }
    this.curve += (this.curveTarget - this.curve) * Math.min(1, dt * 1.8);

    // Ice patches are static road features; they approach at the player speed.
    for (const patch of this.ice) {
      patch.distanceAhead -= (this.speedKmh / 3.6) * dt;
      if (patch.distanceAhead < -14) {
        patch.x = this.rng() * 6.4 - 3.2;
        patch.distanceAhead = 100 + this.rng() * 85;
      }
    }
    this.onIce = this.ice.some(
      (patch) =>
        Math.abs(patch.distanceAhead) < patch.length / 2 &&
        Math.abs(patch.x - this.playerX) < patch.width / 2 + 0.5
    );

    // Weather targets (fog/snow) fade over ~1.8 s.
    const elapsed = this.config.duration - this.timeLeft;
    const levels = weatherAt(this.weather, elapsed);
    this.fogActive = levels.fog > 0.05;
    this.snowActive = levels.snow > 0.05;
    this.fogLevel += (levels.fog - this.fogLevel) * Math.min(1, dt / 1.8);
    this.snowLevel += (levels.snow - this.snowLevel) * Math.min(1, dt / 1.8);

    this.offroad = Math.abs(this.playerX) > ROAD_HALF_WIDTH;
    const grip = this.offroad
      ? OFFROAD_GRIP
      : this.onIce
        ? ICE_GRIP
        : this.snowLevel > 0.35
          ? SNOW_GRIP
          : 1;

    // Longitudinal physics.
    const throttle = clamp(input.throttle, 0, 1);
    const brake = clamp(input.brake, 0, 1);
    this.knockbackTime = Math.max(0, this.knockbackTime - dt);
    if (throttle > 0.05) this.speedKmh += ACCEL_KMH_S * throttle * dt;
    else if (brake > 0.05) this.speedKmh -= BRAKE_KMH_S * brake * dt;
    else if (this.speedMode === 'coast') this.speedKmh -= COAST_DRAG_KMH_S * dt;
    // After a rear-end the player is knocked back below the car ahead: the
    // throttle cannot cancel it, so the opponent actually pulls away.
    if (this.knockbackTime > 0) this.speedKmh = Math.min(this.speedKmh, this.knockbackSpeed);

    const maxSpeed = MAX_SPEED_KMH * (this.offroad ? OFFROAD_MAX_FACTOR : 1);
    if (this.speedKmh > maxSpeed) this.speedKmh = Math.max(maxSpeed, this.speedKmh - 120 * dt);
    this.speedKmh = clamp(this.speedKmh, 0, maxSpeed);

    // Lateral physics: steering + a gentle curve push. When the player lets go
    // of the steering, a lane assist settles the car into the nearest lane
    // instead of letting the curve drag it into the guardrail.
    const steerInput = clamp(input.steer, -1, 1);
    const speedFactor = clamp(this.speedKmh / 90, 0.15, 1);
    const steer = steerInput * STEER_RATE * speedFactor * grip;
    const speedRatio = this.speedKmh / MAX_SPEED_KMH;
    const curvePush =
      -this.curve *
      speedRatio *
      speedRatio *
      CENTRIFUGAL_FORCE *
      (1.15 - grip * 0.5);
    const onRoad = Math.abs(this.playerX) <= ROAD_HALF_WIDTH;
    let assist = 0;
    if (Math.abs(steerInput) <= STEER_DEADZONE && onRoad) {
      let lane = LANE_X[0] as number;
      for (const laneX of LANE_X) {
        if (Math.abs(laneX - this.playerX) < Math.abs(lane - this.playerX)) lane = laneX;
      }
      assist =
        clamp(
          -(this.playerX - lane) * LANE_ASSIST - this.playerVelX * LANE_ASSIST_DAMP,
          -4,
          4,
        ) *
          grip -
        curvePush;
    }
    this.playerVelX +=
      (steer + curvePush + assist - this.playerVelX) * Math.min(1, dt * 10 * grip);
    this.playerX += this.playerVelX * dt;

    // Guardrail: the car cannot leave the road past the rail. Contact kills
    // the outward slide and scrapes a little speed (with a short cooldown).
    this.railCooldown = Math.max(0, this.railCooldown - dt);
    let scraped = false;
    if (this.playerX > GUARDRAIL_LIMIT) {
      this.playerX = GUARDRAIL_LIMIT;
      if (this.playerVelX > 0) {
        this.playerVelX = 0;
        scraped = true;
      }
    } else if (this.playerX < -GUARDRAIL_LIMIT) {
      this.playerX = -GUARDRAIL_LIMIT;
      if (this.playerVelX < 0) {
        this.playerVelX = 0;
        scraped = true;
      }
    }
    if (scraped && this.railCooldown <= 0) {
      this.railCooldown = GUARDRAIL_SCRAPE_COOLDOWN;
      this.speedKmh = Math.max(0, this.speedKmh * GUARDRAIL_SCRAPE_KEEP);
      this.push({ type: 'scrape', value: Math.min(1, this.speedKmh / MAX_SPEED_KMH) });
    }

    this.distance += (this.speedKmh / 3.6) * dt;
    this.topSpeed = Math.max(this.topSpeed, this.speedKmh);

    // V2: Drift mechanics
    this.driftState = calculateDrift(
      input,
      this.playerX,
      this.playerVelX,
      this.speedKmh,
      this.offroad,
      this.onIce,
      this.driftState
    );

    // V2: Apply speed mode to drift
    this.driftState = applySpeedModeToDrift(this.driftState, this.speedMode, input.throttle);

    // V2: Speed bonus on pass events
    // (handled in onPass callback with scoreMultiplier)

    // Gears.
    const gear = gearFor(this.speedKmh);
    if (gear !== this.gear) {
      this.gear = gear;
      this.push({ type: 'gear_shift' });
    }
    this.rpm = rpmFor(this.speedKmh, this.gear);

    // Traffic (relative motion, lane changes, collisions, overtakes, spawns).
    this.collisionCooldown = Math.max(0, this.collisionCooldown - dt);
    this.traffic.update(dt, this.speedKmh, this.playerX, {
      onPass: () => {
        this.carsPassed += 1;
        const { score, newState } = calculateSpeedBonus(this.speedKmh, PASS_SCORE, this.speedBonusState);
        this.speedBonusState = newState;
        this.score += Math.round(score * this.scoreMultiplier());
        this.push({ type: 'pass' });
      },
      onCollision: (car, intensity, rear) => {
        if (this.collisionCooldown > 0) return;
        this.collisionCooldown = COLLISION_COOLDOWN;
        if (rear) {
          // Bounce back: the car ahead is left untouched, and the player drops
          // below its speed for a short window so the gap opens again.
          this.knockbackTime = KNOCKBACK_TIME;
          this.knockbackSpeed = Math.max(
            18,
            Math.min(this.speedKmh, car.speed) * KNOCKBACK_SPEED_FACTOR,
          );
          this.speedKmh = Math.min(this.speedKmh, this.knockbackSpeed);
        } else {
          this.speedKmh = Math.max(0, this.speedKmh * (1 - (1 - SIDE_COLLISION_KEEP) * intensity));
          this.playerVelX += (car.x >= this.playerX ? 1 : -1) * 1.3;
        }
        this.collisions += 1;
        this.cleanDay = false;
        this.push({ type: 'collision', value: intensity });
      },
    });

    if (this.carsPassed >= this.config.target) {
      this.finishDay();
    }
  }

  private scoreMultiplier(): number {
    return this.mode === 'endless' ? 1 + 0.25 * Math.max(0, this.day - 5) : 1;
  }

  private finishDay(): void {
    const secondsLeft = Math.max(0, this.timeLeft);
    this.score += DAY_CLEAR_BONUS * this.day + Math.round(PASS_SCORE * secondsLeft);
    const finalDay = this.mode === 'campaign' && this.day >= CAMPAIGN_DAYS;

    // V2: Check dynamic achievements at day end
    const phase = this.phase();
    const { newProgress, newAchievements } = checkDynamicAchievements(
      this.achievementProgress,
      this.events,
      this.driftState,
      this.topSpeed,
      this.collisions,
      this.day,
      phase,
      this.mode
    );
    this.achievementProgress = newProgress;
    this.newAchievements = newAchievements;

    if (finalDay) {
      this.score += TROPHY_BONUS;
      this.status = 'trophy';
      this.push({ type: 'trophy' });
    } else {
      this.status = 'day_clear';
      this.push({ type: 'day_clear' });
    }
  }

  private push(event: GameEvent): void {
    this.events.push(event);
  }

  drainEvents(): GameEvent[] {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  readResult(): DayResult {
    return {
      day: this.day,
      carsPassed: this.carsPassed,
      carsTarget: this.config.target,
      score: this.score,
      collisions: this.collisions,
      timeLeft: Math.max(0, this.timeLeft),
      clean: this.cleanDay,
      endless: this.mode === 'endless',
    };
  }

  readHud(out: HudSnapshot): void {
    const progress = clamp(1 - this.timeLeft / this.config.duration, 0, 1);
    out.status = this.status;
    out.day = this.day;
    out.phase = this.phase();
    out.weather = this.weatherKind();
    out.carsPassed = this.carsPassed;
    out.carsTarget = this.config.target;
    out.speedKmh = Math.round(this.speedKmh);
    out.gear = this.gear + 1;
    out.score = this.score;
    out.timeLeft = this.timeLeft;
    out.timeTotal = this.config.duration;
    out.lowTime = this.timeLeft < LOW_TIME_SECONDS && this.status === 'playing';
    out.progress = this.carsPassed / this.config.target;
    out.timeProgress = this.timeLeft / this.config.duration;
    out.frozen = this.status !== 'playing';
  }

  phase(): Phase {
    const progress = clamp(1 - this.timeLeft / this.config.duration, 0, 1);
    if (this.config.city) return progress < 0.24 ? 'sunset' : 'night';
    return phaseFor(progress);
  }

  private lightAt(progress: number): number {
    const base = lightFor(progress);
    // Day 4 is the dusk/night city: it never reaches full daylight.
    return this.config.city ? Math.min(2, base + 0.62) : base;
  }

  weatherKind(): WeatherKind {
    if (this.fogActive) return 'fog';
    if (this.snowActive) return 'snow';
    return 'clear';
  }

  private syncSim(): void {
    const progress = clamp(1 - this.timeLeft / this.config.duration, 0, 1);
    sim.status = this.status;
    sim.mode = this.mode;
    sim.day = this.day;
    sim.phase = this.phase();
    sim.weather = this.weatherKind();
    sim.speedKmh = this.speedKmh;
    sim.playerX = this.playerX;
    sim.playerVelX = this.playerVelX;
    sim.curve = this.curve;
    sim.distance = this.distance;
    sim.progress = progress;
    sim.light = this.lightAt(progress);
    sim.fog = this.fogLevel;
    sim.snow = this.snowLevel;
    sim.offroad = this.offroad;
    sim.onIce = this.onIce;
    sim.timeLeft = this.timeLeft;
    sim.timeTotal = this.config ? this.config.duration : 0;
    sim.carsPassed = this.carsPassed;
    sim.carsTarget = this.config ? this.config.target : 0;
    sim.score = this.score;
    sim.gear = this.gear;
    sim.rpm = this.rpm;
    sim.countdown = this.countdown;
    sim.lowTime = this.timeLeft < LOW_TIME_SECONDS && this.status === 'playing';
    sim.city = this.config ? this.config.city : false;
    sim.paused = this.status !== 'playing';

    // V2: Sync new gameplay state
    sim.driftScore = this.driftState.driftScore;
    sim.isDrifting = this.driftState.isDrifting;
    sim.newAchievements = this.newAchievements;
    sim.topSpeed = this.topSpeed;
    this.newAchievements = []; // Clear after sync
  }
}

export const engine = new EnduranceEngine();

/** Leaves the simulation idle while menus are up. */
export function stopEngine(): void {
  engine.status = 'title';
  engine.speedKmh = 0;
  engine.playerVelX = 0;
  sim.status = 'title';
  sim.speedKmh = 0;
}

/** Headless helper used by the density test (section 3.7). */
export function simulateDay(config: DayConfig, seed = 12345): {
  passes: number;
  collisions: number;
  spacing: number;
  effectiveRate: number;
  timeToTarget: number;
  ratio: number;
  viability: boolean;
} {
  const traffic = new TrafficDirector();
  traffic.reset(config, mulberry32(hashSeed(seed, 7)));
  const dt = 1 / 60;
  const steps = Math.ceil(config.duration / dt);
  // A competent driver holds close to the car's top speed on the straight.
  const speed = 250;
  const gapFor = (laneX: number): number => {
    let gap = 110;
    for (const car of traffic.cars) {
      if (!car.active || car.distanceAhead < -6) continue;
      if (Math.abs(car.x - laneX) > 1.7) continue;
      if (car.distanceAhead < gap) gap = car.distanceAhead;
    }
    return gap;
  };

  let passes = 0;
  const hitCars = new Set<TrafficCar>();
  let playerX = 0;
  let targetLane = 1;

  for (let i = 0; i < steps; i++) {
    // Competent driver: scan the three lanes and commit to the nearest lane
    // whose next car leaves enough room to complete the lane change. Decisions
    // are taken at lane centres only, so the driver never ping-pongs through an
    // occupied middle lane and clips a car mid-change.
    if (Math.abs(playerX - LANE_X[targetLane]) < 0.02) {
      const gaps = LANE_X.map(gapFor);
      let best = targetLane;
      for (const lane of [targetLane - 1, targetLane + 1]) {
        if (lane < 0 || lane > 2) continue;
        const urgent = gaps[targetLane] < 30 && gaps[lane] > gaps[targetLane] + 4;
        if (gaps[lane] > gaps[targetLane] + 10 && (gaps[lane] >= 45 || urgent)) best = lane;
      }
      targetLane = best;
    }

    const step = 9 * dt;
    playerX += clamp(LANE_X[targetLane] - playerX, -step, step);

    traffic.update(dt, speed, playerX, {
      onPass: () => {
        passes += 1;
      },
      onCollision: (car) => {
        hitCars.add(car);
      },
    });
  }

  const timeToTarget = config.target / Math.max(0.0001, config.effectiveRate);
  return {
    passes,
    collisions: hitCars.size,
    spacing: config.spacing,
    effectiveRate: config.effectiveRate,
    timeToTarget,
    ratio: passes / config.target,
    viability: config.viability,
  };
}


