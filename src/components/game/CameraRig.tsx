'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { fx } from '@/utils/fxBus';
import { sim } from '@/utils/simBus';

const BASE_Y = 2.55;
const BASE_Z = 6.35;
const PLAYING_LOOK = new THREE.Vector3(0, 0.72, -20);
const IDLE_LOOK = new THREE.Vector3(0, 1.05, -22);

/** Low rear chase camera, ~4° downward, horizon at ~1/3 from the top. */
export function CameraRig() {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const lastFov = useRef(camera.fov);
  const look = useMemo(() => new THREE.Vector3(), []);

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

    if (idle) {
      camera.position.set(
        Math.sin(t * 0.24) * 0.85,
        BASE_Y + 0.35 + Math.sin(t * 0.33) * 0.12,
        BASE_Z + Math.sin(t * 0.18) * 0.45
      );
      look.copy(IDLE_LOOK);
    } else {
      const rumble = sim.offroad && sim.speedKmh > 40 ? 0.045 : 0;
      const shake = fx.shake * 0.14 + rumble;
      camera.position.set(
        Math.sin(t * 47.0) * shake,
        BASE_Y + Math.sin(t * 39.0) * shake * 0.65,
        BASE_Z
      );
      look.copy(PLAYING_LOOK);
    }
    camera.lookAt(look);
  });

  return null;
}
