'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { biomeFor } from '@/game/biomes';
import { paletteFor } from '@/game/palette';
import { sim } from '@/utils/simBus';

/**
 * Global fog + snowfall. Visibility is driven by the weather director:
 * fog density reaches ~0.04 in the dense Day 5 bank (≈35 m visibility).
 */
export function Weather() {
  const scene = useThree((state) => state.scene);

  const snow = useMemo(() => {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 70;
      positions[i * 3 + 1] = rand() * 34;
      positions[i * 3 + 2] = 2 - rand() * 112;
      speeds[i] = 5 + rand() * 9;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
    }
    const map = new THREE.CanvasTexture(canvas);
    const material = new THREE.PointsMaterial({
      size: 0.34,
      map,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      sizeAttenuation: true,
    });
    return { geometry, material, positions, speeds, count };
  }, []);

  useFrame((_, delta) => {
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) {
      const palette = paletteFor(sim.light, biomeFor(sim.day, sim.mode));
      fog.color.set(palette.fog);
      const nightBoost = 1 + Math.max(0, sim.light - 1) * 0.22;
      fog.density = (0.0022 + sim.fog * 0.042 + sim.snow * 0.008) * nightBoost;
    }

    const intensity = sim.snow;
    snow.material.opacity = intensity * 0.9;
    if (intensity < 0.02) return;

    const dt = Math.min(0.05, delta);
    const { positions, speeds, count } = snow;
    for (let i = 0; i < count; i++) {
      positions[i * 3] += (Math.sin(i + sim.distance * 0.05) * 1.8 + 2.2) * dt;
      positions[i * 3 + 1] -= speeds[i] * dt;
      positions[i * 3 + 2] += 6 * dt;
      if (positions[i * 3 + 1] < 0) {
        positions[i * 3 + 1] = 32 + (i % 7);
      }
      if (positions[i * 3 + 2] > 2) positions[i * 3 + 2] = -110;
      if (positions[i * 3] > 45) positions[i * 3] = -45;
    }
    snow.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points geometry={snow.geometry} frustumCulled={false}>
      <primitive object={snow.material} attach="material" />
    </points>
  );
}
