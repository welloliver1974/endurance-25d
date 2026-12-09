'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { fx } from '@/utils/fxBus';
import { sim } from '@/utils/simBus';

const BASE_Y = 2.55;
const BASE_Z = 6.35;
/** Time constant (s) of the lateral chase follow: the camera trails quick lane changes slightly, then settles squarely behind the car. */
const CAMERA_FOLLOW_TIME = 0.18;
const PLAYING_LOOK = new THREE.Vector3(0, 0.72, -20);
const IDLE_LOOK = new THREE.Vector3(0, 1.05, -22);

/**
 * Low rear chase camera that follows the car laterally, ~4° downward,
 * horizon at ~1/3 from the top. Because the camera stays behind the car,
 * the flat rear sprite is always seen straight-on — in the centre lane,
 * in the side lanes and on the shoulder alike — instead of at an angle
 * that made the car look tilted towards the side it was driving on.
 */
export function CameraRig() {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const lastFov = useRef(camera.fov);
  const look = useMemo(() => new THREE.Vector3(), []);
  /** Smoothed camera X: trails `sim.playerX` so lane changes read as the road sliding, not the car rotating. */
  const camX = useRef(0);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    fx.shake = Math.max(0, fx.shake - delta * 2.3);

    const idle = sim.status === 'title' || sim.status === 'loading' || sim.status === 'how_to_play';
    const speedRatio = Math.min(1, sim.speedKmh / 255);
    const fov = idle ? 58 : 62 + 6 * speedRatio;
    if (Math.abs(fov - lastFov.current) > 0.05) {
      lastFov.current = fov;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const followBlend = 1 - Math.exp(-Math.min(delta, 0.05) / CAMERA_FOLLOW_TIME);
    camX.current += (sim.playerX - camX.current) * followBlend;
    if (Math.abs(sim.playerX - camX.current) < 0.002) camX.current = sim.playerX;

    if (idle) {
      camera.position.set(
        camX.current + Math.sin(t * 0.24) * 0.85,
        BASE_Y + 0.35 + Math.sin(t * 0.33) * 0.12,
        BASE_Z + Math.sin(t * 0.18) * 0.45
      );
      look.copy(IDLE_LOOK);
      look.x = camX.current;
    } else {
      const rumble = sim.offroad && sim.speedKmh > 40 ? 0.045 : 0;
      const shake = fx.shake * 0.14 + rumble;
      camera.position.set(
        camX.current + Math.sin(t * 47.0) * shake,
        BASE_Y + Math.sin(t * 39.0) * shake * 0.65,
        BASE_Z
      );
      look.copy(PLAYING_LOOK);
      look.x = camX.current;
    }
    camera.lookAt(look);
  });

  return null;
}
