'use client';

import { useFrame } from '@react-three/fiber';
import { engine } from '@/game/engine';
import { input } from '@/game/input';
import { useGameStore } from '@/store/gameStore';
import { fx } from '@/utils/fxBus';
import { vibrate } from '@/utils/haptics';
import { sim } from '@/utils/simBus';
import { sound } from '@/utils/soundEngine';

/**
 * Drives the pure engine from the render loop and translates discrete events
 * into audio, haptics and visual effects. One store read per frame, no writes
 * unless the status actually changed.
 */
export function Simulation() {
  useFrame((_, delta) => {
    input.poll();
    engine.update(delta, input.state);
    useGameStore.getState().syncFromEngine();

    const events = engine.drainEvents();
    const haptics = useGameStore.getState().settings.hapticsEnabled;

    for (const event of events) {
      switch (event.type) {
        case 'pass':
          sound.playPass();
          fx.pass = 1;
          break;
        case 'collision':
          sound.playCollision(event.value ?? 1);
          if (haptics) vibrate([0, 38, 24, 30], true);
          fx.shake = Math.min(1, 0.45 + (event.value ?? 0.5));
          fx.collision = 1;
          fx.spark = 1;
          fx.sparkX = sim.playerX;
          fx.sparkZ = 0;
          fx.smoke = 1;
          fx.smokeX = sim.playerX;
          fx.smokeZ = 0;
          break;
        case 'scrape':
          sound.playCollision(0.2);
          fx.shake = Math.max(fx.shake, 0.12);
          fx.spark = 1;
          fx.sparkX = sim.playerX;
          fx.sparkZ = 0;
          break;
        case 'countdown':
          sound.playCountdown(event.value ?? 1);
          break;
        case 'go':
          sound.playCountdown(0);
          break;
        case 'low_time':
          sound.playLowTime();
          break;
        case 'gear_shift':
          sound.playGearShift();
          break;
        default:
          break;
      }
    }

    // Update curve surface data for lighting calculations
    fx.curve = sim.curve;
    fx.surface = sim.offroad ? 'offroad' : (sim.onIce ? 'ice' : 'road');

    sound.updateContinuous({
      speedKmh: sim.speedKmh,
      maxSpeedKmh: 255,
      gear: sim.gear,
      rpm: sim.rpm,
      offroad: sim.offroad,
      ice: sim.onIce,
      snow: sim.snow > 0.4,
      paused: sim.status !== 'playing',
      muted: useGameStore.getState().settings.isMuted,
    });
  });

  return null;
}
