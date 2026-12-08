import {
  CAR_HALF_LENGTH,
  DRAW_DISTANCE,
  LANE_CHANGE_MIN_AHEAD,
  LANE_CHANGE_MIN_BEHIND,
  LANE_WINDOW,
  LANE_X,
  MIN_SPACING,
  OPEN_LANE_WINDOW,
  OPPONENT_HALF_WIDTH,
  PLAYER_HALF_WIDTH,
  ROAD_HALF_WIDTH,
  TRAFFIC_POOL,
} from './constants';
import type { DayConfig, TrafficCar } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const LANES = [0, 1, 2] as const;

export interface TrafficCallbacks {
  onPass: (car: TrafficCar) => void;
  onCollision: (car: TrafficCar, intensity: number, rear: boolean) => void;
}

function makeCar(): TrafficCar {
  const car: TrafficCar = {
    active: false,
    lane: 1,
    x: 0,
    distanceAhead: 0,
    speed: 0,
    baseSpeed: 0,
    color: 0,
    counted: false,
    visible: 0,
    laneTimer: 0,
    changing: false,
    signal: 0,
    targetLane: 1,
    spawnFlash: 0,
    hitTime: 0,
    hitDir: 0,
  };
  return car;
}

function resetCar(car: TrafficCar): void {
  car.active = false;
  car.lane = 1;
  car.targetLane = 1;
  car.x = 0;
  car.distanceAhead = 0;
  car.speed = 0;
  car.baseSpeed = 0;
  car.color = 0;
  car.counted = false;
  car.visible = 0;
  car.laneTimer = 0;
  car.changing = false;
  car.signal = 0;
  car.spawnFlash = 0;
  car.hitTime = 0;
  car.hitDir = 0;
}

/**
 * Traffic pool + director.
 *
 * The reference game puts the player in a much faster car and lets them slice
 * past slow traffic. The old tuning did the opposite: it packed three lanes
 * with cars at a ~9 m spacing, which felt like a rolling wall. This director
 * keeps the pass rate required by the clock while giving the road air:
 *
 * - slow traffic (50–100 km/h) and wide longitudinal spacing;
 * - a clean launch window in front of the player;
 * - never three cars abreast, and a free lane every 20 m;
 * - lane changes disabled on days 1–2 and rare/announced later;
 * - fixed pool, no allocation in the loop, no hidden rubber-banding.
 */
export class TrafficDirector {
  readonly cars: TrafficCar[] = [];
  private config: DayConfig | null = null;
  private rng: () => number = Math.random;
  private laneCursor = 0;

  constructor() {
    for (let i = 0; i < TRAFFIC_POOL; i++) this.cars.push(makeCar());
  }

  reset(config: DayConfig, rng: () => number): void {
    this.config = config;
    this.rng = rng;
    this.laneCursor = 1;
    for (const car of this.cars) resetCar(car);
    this.placeInitial(config);
  }

  /** Largada limpa: só preenche o que cabe depois da janela livre. */
  private placeInitial(config: DayConfig): void {
    const start = config.initialClearRun;
    const spacing = config.spacing;
    const budget = Math.min(
      config.visibleTarget,
      Math.max(0, Math.floor((DRAW_DISTANCE - 24 - start) / spacing) + 1)
    );

    for (let i = 0; i < budget; i++) {
      const car = this.cars[i];
      const distance = start + i * spacing;
      const lane = this.pickLane(distance, MIN_SPACING * 0.92);
      if (lane < 0) continue;
      this.activate(car, distance, lane, config);
      car.visible = this.visibility(distance);
      this.laneCursor = (lane + 1) % 3;
    }
  }

  private visibility(distance: number): number {
    return clamp((DRAW_DISTANCE - 10 - distance) / 25, 0, 1);
  }

  private laneOf(car: TrafficCar): number {
    return car.changing ? car.targetLane : car.lane;
  }

  /**
   * Occupancy map around a distance. A lane counts as occupied if a car is
   * physically there or currently merging into it.
   */
  private lanesNear(distance: number, window: number, ignore?: TrafficCar): boolean[] {
    const occupied = [false, false, false];
    for (const car of this.cars) {
      if (!car.active || car === ignore) continue;
      if (Math.abs(car.distanceAhead - distance) > window) continue;
      occupied[car.lane] = true;
      if (car.changing) occupied[car.targetLane] = true;
    }
    return occupied;
  }

  private laneClear(lane: number, distance: number, minGap: number, ignore?: TrafficCar): boolean {
    for (const car of this.cars) {
      if (!car.active || car === ignore) continue;
      if (car.lane !== lane && !(car.changing && car.targetLane === lane)) continue;
      if (Math.abs(car.distanceAhead - distance) < minGap) return false;
    }
    return true;
  }

  /**
   * Hard rules for any placement:
   * 1. same-lane gap >= minGap;
   * 2. no three cars abreast inside LANE_WINDOW;
   * 3. at least one lane stays free inside OPEN_LANE_WINDOW.
   */
  private canPlace(lane: number, distance: number, minGap: number, ignore?: TrafficCar): boolean {
    if (!this.laneClear(lane, distance, minGap, ignore)) return false;

    const near = this.lanesNear(distance, LANE_WINDOW * 2.2, ignore);
    if (near[lane]) return false;
    near[lane] = true;
    if (near[0] && near[1] && near[2]) return false;

    const open = this.lanesNear(distance, OPEN_LANE_WINDOW, ignore);
    open[lane] = true;
    if (open[0] && open[1] && open[2]) return false;

    return true;
  }

  private pickLane(distance: number, minGap: number): number {
    const order = LANES.map((_, i) => (this.laneCursor + i) % 3);
    for (const lane of order) {
      if (this.canPlace(lane, distance, minGap)) return lane;
    }
    return -1;
  }

  private activate(car: TrafficCar, distance: number, lane: number, config: DayConfig): void {
    car.active = true;
    car.lane = lane;
    car.targetLane = lane;
    car.x = LANE_X[lane];
    car.distanceAhead = distance;
    // Enduro traffic flows as one slow, predictable stream: every car keeps
    // the day's cruise speed, so the field never packs itself into a wall.
    car.speed = config.avgTrafficKmh;
    car.baseSpeed = car.speed;
    car.color = Math.floor(this.rng() * 6);
    car.counted = false;
    car.visible = this.visibility(distance);
    car.laneTimer = 3 + this.rng() * 4;
    car.changing = false;
    car.signal = 0;
    car.spawnFlash = 0;
  }

  private spawnOne(config: DayConfig): boolean {
    const free = this.cars.find((car) => !car.active);
    if (!free) return false;

    const start = this.laneCursor;
    for (let attempt = 0; attempt < 7; attempt++) {
      const lane = (start + attempt) % 3;
      const distance = DRAW_DISTANCE - 6 - ((attempt * 2.3 + this.rng() * 7) % 10);
      if (this.canPlace(lane, distance, config.spacing * 0.85)) {
        this.activate(free, distance, lane, config);
        free.spawnFlash = 1;
        this.laneCursor = (lane + 1) % 3;

        // Loose pairs: a second car in an adjacent lane, never a wall.
        if (this.rng() < 0.3) {
          const mate = this.cars.find((car) => !car.active);
          if (mate) {
            const mateLane = (lane + (this.rng() < 0.5 ? 1 : 2)) % 3;
            const mateDistance = distance - 3 - this.rng() * 4;
            if (this.canPlace(mateLane, mateDistance, config.spacing * 0.85)) {
              this.activate(mate, mateDistance, mateLane, config);
              mate.spawnFlash = 1;
            }
          }
        }
        return true;
      }
    }
    return false;
  }

  /**
   * A lane change takes roughly 1.3 s (signal plus merge). A car that merges
   * into the player's lane inside that window would cut the player off at
   * 240 km/h, which reads as an unavoidable hit. Keep those cars in their lane.
   */
  private cutsOffPlayer(
    car: TrafficCar,
    targetLane: number,
    playerSpeedKmh: number,
    playerX: number,
  ): boolean {
    if (car.distanceAhead < 0) return false;
    if (Math.abs(LANE_X[targetLane] - playerX) > PLAYER_HALF_WIDTH + OPPONENT_HALF_WIDTH + 0.6) {
      return false;
    }
    const closing = (playerSpeedKmh - car.speed) / 3.6;
    if (closing <= 1) return false;
    return car.distanceAhead / closing < 1.6;
  }

  /**
   * Relative speeds can eventually line three lanes up. Far from the player,
   * let one of those cars merge into a free lane: it is a natural-looking way
   * to keep a passing line open without teleporting anyone.
   */
  private breakWalls(
    config: DayConfig,
    playerSpeedKmh: number,
    playerX: number,
  ): void {
    if (config.laneChangeChance <= 0) return;
    let started = 0;
    for (const car of this.cars) {
      if (started >= 2) break;
      if (!car.active || car.changing) continue;
      if (car.distanceAhead < 60) continue;

      const near = this.lanesNear(car.distanceAhead, LANE_WINDOW, car);
      const blocked = [0, 1, 2].filter((lane) => lane !== car.lane && near[lane]).length;
      if (blocked < 2) continue;

      for (const target of [car.lane - 1, car.lane + 1]) {
        if (target < 0 || target > 2) continue;
        if (!this.laneClear(target, car.distanceAhead, MIN_SPACING * 1.3, car)) continue;
        if (this.cutsOffPlayer(car, target, playerSpeedKmh, playerX)) continue;

        const after = this.lanesNear(car.distanceAhead, LANE_WINDOW * 2.2, car);
        after[target] = true;
        if (after[0] && after[1] && after[2]) continue;

        car.changing = true;
        car.targetLane = target;
        car.signal = 0.8;
        started += 1;
        break;
      }
    }
  }

  update(dt: number, playerSpeedKmh: number, playerX: number, callbacks: TrafficCallbacks): void {
    const config = this.config;
    if (!config) return;

    // 1. Relative motion in the player's frame.
    for (const car of this.cars) {
      if (!car.active) continue;
      car.distanceAhead -= ((playerSpeedKmh - car.speed) / 3.6) * dt;
      car.visible = this.visibility(car.distanceAhead);
      if (car.spawnFlash > 0) car.spawnFlash = Math.max(0, car.spawnFlash - dt * 2);
      if (car.distanceAhead > DRAW_DISTANCE + 12) car.active = false;
    }

    // 1b. Impact reaction: a car that has just been hit swerves away, loses
    // speed, then eases back into its own lane. It never disappears on contact,
    // so a collision reads as a shove instead of a ghost hit.
    for (const car of this.cars) {
      if (!car.active) continue;
      if (car.hitTime > 0) {
        car.hitTime -= dt;
        // Shoved all the way out of the racing line (shoulder/outer lane), so
        // the player drives past it instead of bumping the same car again.
        car.x = clamp(
          car.x + car.hitDir * 3.6 * dt,
          -(ROAD_HALF_WIDTH - 0.9),
          ROAD_HALF_WIDTH - 0.9,
        );
        // Knocked forward by the impact, then it settles back to its cruising speed.
        car.speed += (car.baseSpeed - car.speed) * Math.min(1, dt * 1.7);
        if (car.hitTime <= 0) car.speed = car.baseSpeed;
      } else if (!car.changing && Math.abs(car.x - LANE_X[car.lane]) > 0.02) {
        car.x += (LANE_X[car.lane] - car.x) * Math.min(1, dt * 2.2);
      }
    }

    // 1c. Break accidental three-lane walls far from the player.
    this.breakWalls(config, playerSpeedKmh, playerX);

    // 2. Lane-change intent: only late days, only far from the player.
    if (config.laneChangeChance > 0) {
      for (const car of this.cars) {
        if (!car.active || car.changing || car.hitTime > 0) continue;
        car.laneTimer -= dt;
        if (car.laneTimer > 0) continue;

        car.laneTimer = 5 + this.rng() * 5;
        const farAhead =
          car.distanceAhead > LANE_CHANGE_MIN_AHEAD ||
          car.distanceAhead < -LANE_CHANGE_MIN_BEHIND;
        if (!farAhead || this.rng() > config.laneChangeChance) continue;

        const dir = this.rng() < 0.5 ? -1 : 1;
        const target = car.lane + dir;
        if (target < 0 || target > 2) continue;
        if (!this.laneClear(target, car.distanceAhead, MIN_SPACING * 1.3, car)) continue;
        if (this.cutsOffPlayer(car, target, playerSpeedKmh, playerX)) continue;

        const near = this.lanesNear(car.distanceAhead, LANE_WINDOW * 2.2, car);
        near[target] = true;
        if (near[0] && near[1] && near[2]) continue;

        car.changing = true;
        car.targetLane = target;
        car.signal = 0.8;
      }
    }

    // 3. Traffic keeps its own lane: slower car ahead caps the follower.
    for (let i = 0; i < this.cars.length; i++) {
      const a = this.cars[i];
      if (!a.active || a.changing || a.hitTime > 0) continue;
      for (let j = 0; j < this.cars.length; j++) {
        if (i === j) continue;
        const b = this.cars[j];
        if (!b.active || b.hitTime > 0 || this.laneOf(b) !== a.lane) continue;
        const gap = b.distanceAhead - a.distanceAhead;
        if (gap > 0 && gap < MIN_SPACING * 1.4 && a.speed > b.speed) {
          a.speed = b.speed;
        }
      }
    }

    // 4. Merge animation.
    for (const car of this.cars) {
      if (!car.active || !car.changing) continue;
      car.signal -= dt;
      const targetX = LANE_X[car.targetLane];
      car.x += (targetX - car.x) * Math.min(1, dt * 5);
      if (car.signal <= 0) {
        car.lane = car.targetLane;
        car.x = LANE_X[car.lane];
        car.changing = false;
      }
    }

    // 5. Collisions with the player (forgiving AABB). A car that was just hit is
    // skipped, so one impact cannot turn into a chain of hits on the same car.
    for (const car of this.cars) {
      if (!car.active || car.hitTime > 0) continue;
      if (Math.abs(car.distanceAhead) >= CAR_HALF_LENGTH + 0.45) continue;
      if (Math.abs(car.x - playerX) >= PLAYER_HALF_WIDTH + OPPONENT_HALF_WIDTH - 0.45) continue;

      // A rear-end is a mostly head-on overlap with a slower car. A lateral
      // overlap (lane-change sideswipe) keeps more of the player speed.
      const lateral = Math.abs(car.x - playerX);
      const rear = playerSpeedKmh > car.speed + 8 && lateral < 1.05;
      const intensity = clamp(Math.abs(playerSpeedKmh - car.speed) / 110, 0.2, 1);
      callbacks.onCollision(car, intensity, rear);

      // Shove the opponent out of the way instead of letting the player drive
      // through it. A hit car is not scored as a clean pass.
      const side = Math.sign(car.x - playerX);
      car.counted = true;
      car.changing = false;
      car.hitTime = 1.1;
      car.hitDir = side !== 0 ? side : car.lane === 0 ? -1 : car.lane === 2 ? 1 : playerX >= 0 ? 1 : -1;
      // Knocked forward by the impact so it stays visible while it swerves,
      // then it settles back to its cruising speed.
      car.speed = Math.min(200, Math.max(car.speed * 0.55, playerSpeedKmh * 0.9));
      break;
    }

    // 6. Overtakes + recycling. A hit car never scores a pass, but it still
    // frees its pool slot like any other overtaken car.
    for (const car of this.cars) {
      if (!car.active) continue;
      if (car.distanceAhead < -CAR_HALF_LENGTH) {
        if (!car.counted) {
          car.counted = true;
          callbacks.onPass(car);
        }
        car.active = false;
      }
    }

    let active = this.activeCount();
    let attempts = 0;
    while (active < config.visibleTarget && attempts < 4) {
      if (!this.spawnOne(config)) break;
      active += 1;
      attempts += 1;
    }
  }

  activeCount(): number {
    let n = 0;
    for (const car of this.cars) if (car.active) n++;
    return n;
  }
}
