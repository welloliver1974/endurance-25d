import assert from 'node:assert/strict';
import {
  CAR_HALF_LENGTH,
  DRAW_DISTANCE,
  GUARDRAIL_LIMIT,
  LANE_WINDOW,
  LANE_X,
  MAX_SPEED_KMH,
  MIN_SPACING,
  OFFROAD_MAX_FACTOR,
  OPEN_LANE_WINDOW,
  TRAFFIC_POOL,
} from '../src/game/constants';
import { computeDayConfig } from '../src/game/days';
import { EnduranceEngine, simulateDay } from '../src/game/engine';
import { opponentTint, playerTint } from '../src/game/palette';
import { mulberry32 } from '../src/game/random';
import { stickFromDrag } from '../src/game/touchSteer';
import type { DayConfig, InputState } from '../src/game/types';
import { createWeatherPlan, weatherAt } from '../src/game/weather';
import { sim } from '../src/utils/simBus';

type TestFn = () => void;
const tests: Array<{ name: string; fn: TestFn }> = [];
const test = (name: string, fn: TestFn) => tests.push({ name, fn });

const idle: InputState = { steer: 0, throttle: 0, brake: 0 };
const full: InputState = { steer: 0, throttle: 1, brake: 0 };

function begin(engine: EnduranceEngine, day: number, mode: 'campaign' | 'endless' | 'practice' = 'campaign') {
  engine.start({ mode, day, seed: 987654321 });
  engine.update(3.5, idle);
  assert.equal(engine.status, 'playing', 'countdown should release the day');
}

function snapshotTraffic(engine: EnduranceEngine) {
  return engine.traffic.cars.map((car) => [
    car.active,
    car.lane,
    Math.round(car.x * 1e6) / 1e6,
    Math.round(car.distanceAhead * 1e6) / 1e6,
    Math.round(car.speed * 1e6) / 1e6,
    car.color,
  ]);
}

/* ------------------------------------------------------------------ days */
test('day table: targets and durations follow the plan', () => {
  for (let day = 1; day <= 5; day++) {
    const config = computeDayConfig(day);
    assert.equal(config.target, day === 1 ? 150 : 220, `day ${day} target`);
    assert.equal(config.duration, day === 1 ? 85 : 90, `day ${day} duration`);
    assert.ok(config.spacing >= MIN_SPACING - 1e-9, `day ${day} spacing floor`);
    assert.ok(config.spacing <= 60, `day ${day} spacing ceiling`);
    assert.ok(config.visibleTarget >= 8 && config.visibleTarget <= TRAFFIC_POOL - 4);
    assert.ok(config.viability, `day ${day} viability`);
    assert.ok(config.trafficMaxKmh <= 90, `day ${day} traffic should stay slow`);
    const required = config.target / config.duration;
    const atTopSpeed = ((MAX_SPEED_KMH - config.avgTrafficKmh) / 3.6) / MIN_SPACING;
    assert.ok(atTopSpeed >= required, `day ${day} viability formula`);
  }
  assert.equal(computeDayConfig(1).laneChangeChance, 0, 'day 1 has no lane changes');
  assert.equal(computeDayConfig(2).laneChangeChance, 0, 'day 2 has no lane changes');
  assert.ok(computeDayConfig(4).laneChangeChance > 0, 'late days allow lane changes');
  assert.equal(computeDayConfig(4).city, true, 'day 4 is the city');
  assert.equal(computeDayConfig(4, 'endless').city, false, 'endless is not the city biome');
});

/* --------------------------------------------------------------- density */
test('a competent driver clears every day with an open road', () => {
  const rows: string[] = [];
  for (let day = 1; day <= 5; day++) {
    const config = computeDayConfig(day);
    const result = simulateDay(config, 4242 + day);
    rows.push(
      `  day ${day}: spacing ${result.spacing.toFixed(2)}m · rate ${result.effectiveRate.toFixed(2)}/s · ` +
        `passes ${result.passes} (${(result.ratio * 100).toFixed(0)}%) · ` +
        `contacts ${result.collisions} · target in ${result.timeToTarget.toFixed(1)}s/${config.duration}s`
    );
    assert.ok(
      result.passes >= config.target,
      `day ${day}: ${result.passes} passes should clear ${config.target}`
    );
    assert.ok(
      result.ratio >= 1.02,
      `day ${day}: density ${result.ratio.toFixed(3)} should leave a margin`
    );
    assert.ok(
      result.collisions <= 30,
      `day ${day}: a competent driver should not plow through ${result.collisions} cars`
    );
    assert.ok(
      result.timeToTarget <= config.duration - 4,
      `day ${day}: needs a margin, got ${result.timeToTarget.toFixed(1)}s`
    );
    assert.ok(result.viability);
  }
  console.log(rows.join('\n'));
});

test('the launch window is clear and the road still starts populated', () => {
  const engine = new EnduranceEngine();
  begin(engine, 5);
  assert.ok(engine.traffic.activeCount() >= 5, 'the road must not start empty');
  for (const car of engine.traffic.cars) {
    if (!car.active) continue;
    assert.ok(
      car.distanceAhead >= engine.config.initialClearRun - 1e-6,
      `car spawned inside the launch window: ${car.distanceAhead.toFixed(1)}m`
    );
    assert.ok(car.distanceAhead <= DRAW_DISTANCE + 12);
  }
});

/* --------------------------------------------------------------- runtime */
test('the clock ends the day', () => {
  const engine = new EnduranceEngine();
  begin(engine, 1);
  let steps = 0;
  while (engine.status === 'playing' && steps < 120 * 60) {
    engine.update(1 / 60, idle);
    steps++;
  }
  assert.equal(engine.status, 'game_over');
  assert.equal(engine.timeLeft, 0);
});

test('collisions cost speed but never end the run', () => {
  const engine = new EnduranceEngine();
  begin(engine, 2);
  engine.speedKmh = 240;
  engine.playerX = 0;
  engine.playerVelX = 0;
  const car =
    engine.traffic.cars.find((entry) => entry.active && entry.lane === 1) ??
    engine.traffic.cars.find((entry) => entry.active);
  assert.ok(car, 'an opponent must exist');
  car!.active = true;
  car!.lane = 1;
  car!.targetLane = 1;
  car!.x = 0;
  car!.distanceAhead = 0.6;
  car!.speed = 140;
  car!.baseSpeed = 140;
  car!.counted = false;
  car!.changing = false;
  const before = engine.collisions;
  engine.update(1 / 60, full);
  assert.equal(engine.status, 'playing');
  assert.equal(engine.collisions, before + 1);
  assert.ok(
    engine.speedKmh < car!.speed,
    `the player must fall behind the car ahead (${engine.speedKmh.toFixed(0)} vs ${car!.speed})`,
  );
  assert.ok(engine.speedKmh > 40, `a knockback is not a full stop: ${engine.speedKmh}`);
  assert.equal(car!.active, true, 'the car ahead survives the contact');
  assert.equal(car!.speed, 140, 'the car ahead keeps its speed');
});

test('the shoulder caps speed and the ice drops grip', () => {
  const engine = new EnduranceEngine();
  begin(engine, 1);
  engine.speedKmh = 250;
  engine.playerX = 6.2;
  engine.playerVelX = 0;
  engine.update(1 / 60, idle);
  assert.equal(sim.offroad, true);
  assert.ok(engine.speedKmh <= MAX_SPEED_KMH * OFFROAD_MAX_FACTOR + 0.5);

  const icy = new EnduranceEngine();
  begin(icy, 2);
  icy.ice = [{ active: true, x: 0, width: 3.6, length: 14, distanceAhead: 0 }];
  icy.playerX = 0;
  icy.speedKmh = 180;
  icy.update(1 / 60, idle);
  assert.equal(sim.onIce, true);
});

test('speed mode: inertia keeps the speed, coast bleeds it', () => {
  const engine = new EnduranceEngine();
  begin(engine, 1);
  // Empty road: we are testing longitudinal physics, not traffic.
  engine.config.visibleTarget = 0;
  for (const car of engine.traffic.cars) car.active = false;
  const step = (seconds: number, input: InputState) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) engine.update(1 / 60, input);
  };

  // Inertia (default): releasing the pedals keeps the speed.
  assert.equal(engine.speedMode, 'inertia');
  step(0.6, full);
  const fast = engine.speedKmh;
  step(0.6, idle);
  assert.equal(engine.speedKmh, fast, 'inertia keeps the speed');

  // Coast: releasing the pedals slows the car down.
  engine.setSpeedMode('coast');
  step(0.6, full);
  const faster = engine.speedKmh;
  step(0.6, idle);
  assert.ok(
    engine.speedKmh < faster - 15,
    `coast should bleed speed (${faster} -> ${engine.speedKmh})`,
  );

  // Brake, then release back in inertia: the lower speed is kept.
  engine.setSpeedMode('inertia');
  step(0.4, { steer: 0, throttle: 0, brake: 1 });
  const braked = engine.speedKmh;
  assert.ok(braked < faster, 'brake lowers speed');
  step(0.6, idle);
  assert.equal(engine.speedKmh, braked, 'inertia keeps the braked speed');
});

test('the guardrail keeps the car on the road and scrapes speed', () => {
  const engine = new EnduranceEngine();
  begin(engine, 1);
  // Empty road and inertia mode: isolate the rail from traffic and coast drag.
  engine.config.visibleTarget = 0;
  for (const car of engine.traffic.cars) car.active = false;
  engine.setSpeedMode('inertia');
  engine.speedKmh = 200;
  engine.playerX = 0;
  engine.playerVelX = 0;

  const right = { steer: 1, throttle: 0, brake: 0 };
  for (let i = 0; i < 120; i++) engine.update(1 / 60, right);

  assert.ok(engine.playerX <= GUARDRAIL_LIMIT + 1e-6, `car crossed the rail: ${engine.playerX}`);
  assert.ok(engine.speedKmh < 200, `scraping should cost speed: ${engine.speedKmh}`);
  assert.ok(engine.speedKmh > 150, `a scrape is small: ${engine.speedKmh}`);

  // Steering back to the road still works.
  for (let i = 0; i < 60; i++) engine.update(1 / 60, { steer: -1, throttle: 0, brake: 0 });
  assert.ok(engine.playerX < GUARDRAIL_LIMIT - 1, `car should come back: ${engine.playerX}`);
});

test('releasing the steering settles into the current lane', () => {
  const engine = new EnduranceEngine();
  begin(engine, 1);
  engine.config.visibleTarget = 0;
  for (const car of engine.traffic.cars) car.active = false;
  engine.setSpeedMode('inertia');
  engine.speedKmh = 200;
  engine.playerX = LANE_X[2];
  engine.playerVelX = 0;
  // Force a hard curve for the whole test.
  engine.curve = 1.2;
  engine.curveTarget = 1.2;
  engine.curveTimer = 999;

  for (let i = 0; i < 480; i++) engine.update(1 / 60, idle);
  const drift = Math.abs(engine.playerX - LANE_X[2]);
  assert.ok(drift < 0.1, `hands-off must stay glued to the lane (drift ${drift.toFixed(2)} m)`);
  assert.ok(Math.abs(engine.playerVelX) < 0.2, `hands-off should stop sliding (${engine.playerVelX.toFixed(2)} m/s)`);

  // Deliberate steering still overrides the assist.
  for (let i = 0; i < 45; i++) engine.update(1 / 60, { steer: -1, throttle: 0, brake: 0 });
  assert.ok(engine.playerX < LANE_X[2] - 0.8, `steering should still move the car: ${engine.playerX}`);
});

test('a pass counts once and retrying zeroes the score', () => {
  const engine = new EnduranceEngine();
  begin(engine, 1);
  engine.speedKmh = 200;
  const car = engine.traffic.cars.find((entry) => entry.active);
  assert.ok(car);
  car!.distanceAhead = -3;
  car!.counted = false;
  engine.update(1 / 60, full);
  assert.ok(engine.carsPassed >= 1);
  assert.ok(engine.score > 0);
  engine.retryDay();
  assert.equal(engine.score, 0);
  assert.equal(engine.carsPassed, 0);
  assert.equal(engine.status, 'countdown');
});

test('completing day 1 clears it; completing day 5 awards the trophy', () => {
  const dayClear = new EnduranceEngine();
  begin(dayClear, 1);
  dayClear.carsPassed = dayClear.config.target;
  dayClear.update(1 / 60, full);
  assert.equal(dayClear.status, 'day_clear');
  assert.ok(dayClear.score >= 500);

  const trophy = new EnduranceEngine();
  begin(trophy, 5);
  trophy.carsPassed = trophy.config.target;
  trophy.update(1 / 60, full);
  assert.equal(trophy.status, 'trophy');
  assert.ok(trophy.score >= 5000);
});

/* ----------------------------------------------------------- determinism */
test('same seed and same input produce the same race', () => {
  const run = () => {
    const engine = new EnduranceEngine();
    engine.start({ mode: 'campaign', day: 3, seed: 777 });
    engine.update(3.5, idle);
    for (let i = 0; i < 900; i++) {
      engine.update(1 / 60, { steer: Math.sin(i / 23) * 0.7, throttle: 1, brake: 0 });
    }
    return {
      speed: engine.speedKmh,
      x: engine.playerX,
      passed: engine.carsPassed,
      score: engine.score,
      time: engine.timeLeft,
      curve: engine.curve,
      traffic: snapshotTraffic(engine),
    };
  };
  assert.deepEqual(run(), run());
});

test('retryDay reuses the same deterministic seed', () => {
  const engine = new EnduranceEngine();
  engine.start({ mode: 'campaign', day: 2, seed: 555 });
  engine.update(3.5, idle);
  for (let i = 0; i < 120; i++) engine.update(1 / 60, full);
  engine.retryDay();
  const fresh = new EnduranceEngine();
  fresh.start({ mode: 'campaign', day: 2, seed: 555 });
  assert.deepEqual(snapshotTraffic(engine), snapshotTraffic(fresh));
});

/* ---------------------------------------------------------------- extras */
test('weather plan is deterministic and inside the day', () => {
  const config = computeDayConfig(5);
  const a = createWeatherPlan(config, mulberry32(9));
  const b = createWeatherPlan(config, mulberry32(9));
  assert.deepEqual(a, b);
  assert.ok(a.length >= 2, 'day 5 has fog and snow');
  for (const event of a) {
    assert.ok(event.start >= 0 && event.end <= config.duration && event.end > event.start);
  }
  const mid = a[0];
  const levels = weatherAt(a, (mid.start + mid.end) / 2);
  assert.ok(levels.fog > 0 || levels.snow > 0);
});

test('night tints stay inside the approved range', () => {
  const player = playerTint(2);
  const opponent = opponentTint(2);
  assert.ok(player >= 0.74 && player <= 0.8, `player tint ${player}`);
  assert.ok(opponent >= 0.55 && opponent <= 0.65, `opponent tint ${opponent}`);
  assert.ok(playerTint(0) === 1);
});

test('large frame steps never produce NaN', () => {
  const engine = new EnduranceEngine();
  begin(engine, 4);
  engine.update(10, { steer: 1, throttle: 1, brake: 0 });
  for (const value of [engine.speedKmh, engine.playerX, engine.playerVelX, engine.curve, engine.timeLeft]) {
    assert.ok(Number.isFinite(value));
  }
  assert.ok(engine.status === 'playing' || engine.status === 'game_over' || engine.status === 'paused');
});

test('traffic has no overlapping cars in the same lane at spawn', () => {
  const engine = new EnduranceEngine();
  begin(engine, 5);
  for (let i = 0; i < 240; i++) engine.update(1 / 60, full);
  const byLane = [0, 1, 2].map((lane) =>
    engine.traffic.cars.filter((car) => car.active && car.lane === lane && !car.changing)
  );
  for (const lane of byLane) {
    const sorted = [...lane].sort((a, b) => a.distanceAhead - b.distanceAhead);
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i].distanceAhead - sorted[i - 1].distanceAhead;
      assert.ok(
        gap >= MIN_SPACING - 3.5 || gap === 0,
        `same-lane gap ${gap.toFixed(2)} (cars ${sorted[i - 1].distanceAhead.toFixed(1)} / ${sorted[i].distanceAhead.toFixed(1)})`
      );
    }
  }
  assert.ok(CAR_HALF_LENGTH > 0);
});

test('traffic never forms a three-lane wall', () => {
  const engine = new EnduranceEngine();
  begin(engine, 5);
  for (let i = 0; i < 600; i++) {
    engine.update(1 / 60, full);
    if (i % 20 !== 0) continue;
    const active = engine.traffic.cars.filter((car) => car.active && !car.changing);
    for (const car of active) {
      const lanes = new Set<number>();
      for (const other of active) {
        if (Math.abs(other.distanceAhead - car.distanceAhead) <= LANE_WINDOW) {
          lanes.add(other.lane);
        }
      }
      assert.ok(
        lanes.size <= 2,
        `three cars abreast at ${car.distanceAhead.toFixed(1)}m (frame ${i})`
      );
    }
  }
});

test('at least one lane stays open across the visible road', () => {
  const engine = new EnduranceEngine();
  begin(engine, 5);
  for (let i = 0; i < 600; i++) {
    engine.update(1 / 60, full);
    if (i % 30 !== 0) continue;
    const active = engine.traffic.cars.filter((car) => car.active);
    for (let start = 0; start < DRAW_DISTANCE; start += OPEN_LANE_WINDOW) {
      const lanes = new Set<number>();
      for (const car of active) {
        if (
          car.distanceAhead >= start - OPEN_LANE_WINDOW / 2 &&
          car.distanceAhead <= start + OPEN_LANE_WINDOW / 2
        ) {
          lanes.add(car.lane);
        }
      }
      assert.ok(
        lanes.size <= 2,
        `all three lanes blocked around ${start}m (frame ${i})`
      );
    }
  }
});

test('lane changes stay off on days 1 and 2', () => {
  for (const day of [1, 2]) {
    const engine = new EnduranceEngine();
    begin(engine, day);
    for (let i = 0; i < 600; i++) engine.update(1 / 60, full);
    assert.ok(
      engine.traffic.cars.every((car) => !car.changing),
      `day ${day} changed lanes`
    );
  }
});

test('touching the joystick near the screen edge never steers', () => {
  // Regression: the origin used to be clamped inward, so a thumb resting on the
  // left edge of the screen read as a permanent hard-left turn.
  assert.equal(stickFromDrag(0).steer, 0, 'a fresh touch never steers');
  assert.equal(stickFromDrag(0).knobX, 0);
  assert.equal(stickFromDrag(2).steer, 0, 'inside the dead zone');
  assert.equal(stickFromDrag(50).knobX, 36, 'knob stops at the ring edge');
  assert.equal(stickFromDrag(50).steer, 1);
  assert.equal(stickFromDrag(-50).steer, -1);
  assert.ok(stickFromDrag(-18).steer < -0.3 && stickFromDrag(-18).steer > -0.5);
});

test('a hit car keeps its lane and speed, and never scores a pass', () => {
  const engine = new EnduranceEngine();
  begin(engine, 2);
  engine.config.visibleTarget = 0;
  for (const other of engine.traffic.cars) other.active = false;
  engine.speedKmh = 200;
  engine.playerX = 0;
  engine.playerVelX = 0;

  const car = engine.traffic.cars[0];
  Object.assign(car, {
    active: true,
    lane: 1,
    targetLane: 1,
    x: 0,
    distanceAhead: 5,
    speed: 55,
    baseSpeed: 55,
    counted: false,
    changing: false,
    hitTime: 0,
    laneTimer: 99,
    signal: 0,
    spawnFlash: 0,
  });

  const passesBefore = engine.carsPassed;
  const collisionsBefore = engine.collisions;
  let collided = false;
  for (let i = 0; i < 120 && !collided; i++) {
    engine.update(1 / 60, full);
    collided = engine.collisions > collisionsBefore;
  }

  assert.ok(collided, 'the cars must collide');
  assert.equal(car.active, true, 'the car must not be destroyed by the contact');
  assert.equal(car.lane, 1, 'the car stays in its lane');
  assert.equal(car.x, 0, 'the car is not shoved sideways');
  assert.equal(car.speed, 55, 'the car ahead keeps its cruising speed');
  assert.equal(car.counted, true, 'a hit car cannot be counted as a clean pass');
  assert.ok(car.hitTime > 0, 'the wobble is armed');
  assert.ok(
    engine.speedKmh < car.speed,
    `the player must fall behind the car ahead (${engine.speedKmh.toFixed(0)} vs ${car.speed} km/h)`,
  );

  // The gap opens while the player is knocked back: the car pulls away.
  const gapAfterHit = car.distanceAhead;
  for (let i = 0; i < 30; i++) engine.update(1 / 60, full);
  assert.ok(
    car.distanceAhead > gapAfterHit,
    `the car ahead must pull away (${gapAfterHit.toFixed(1)} -> ${car.distanceAhead.toFixed(1)} m)`,
  );
  assert.equal(car.active, true, 'the car is still on the road');

  for (let i = 0; i < 300; i++) engine.update(1 / 60, full);
  assert.equal(engine.carsPassed, passesBefore, 'a hit car must never award a pass');
});

/* --------------------------------------------------------------- runner */
let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    failed++;
    console.error(`✗ ${name}`);
    console.error(error instanceof Error ? error.stack ?? error.message : error);
  }
}

console.log(`\n${tests.length - failed}/${tests.length} tests passed`);
if (failed > 0) process.exit(1);
