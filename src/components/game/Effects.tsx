'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { fx } from '@/utils/fxBus';

const COUNT = 64;
const LIFE = 0.65;

/** Collision sparks. One CPU particle system, one draw call. */
export function Effects() {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => new Float32Array(COUNT * 3), []);
  const velocities = useMemo(() => new Float32Array(COUNT * 3), []);
  const life = useRef(0);

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,240,190,1)');
      g.addColorStop(0.4, 'rgba(255,156,44,0.9)');
      g.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame((_, delta) => {
    if (fx.spark > 0) {
      fx.spark = 0;
      life.current = LIFE;
      for (let i = 0; i < COUNT; i++) {
        positions[i * 3] = fx.sparkX + (Math.random() - 0.5) * 1.7;
        positions[i * 3 + 1] = 0.35 + Math.random() * 0.6;
        positions[i * 3 + 2] = fx.sparkZ + 0.7 + (Math.random() - 0.5) * 0.9;
        velocities[i * 3] = (Math.random() - 0.5) * 7.5;
        velocities[i * 3 + 1] = 1.2 + Math.random() * 5.5;
        velocities[i * 3 + 2] = 1 + Math.random() * 2.5;
      }
      if (points.current) {
        (points.current.material as THREE.PointsMaterial).opacity = 1;
        points.current.geometry.attributes.position.needsUpdate = true;
      }
      return;
    }

    if (life.current <= 0) return;

    const dt = Math.min(0.05, delta);
    life.current -= dt;
    for (let i = 0; i < COUNT; i++) {
      velocities[i * 3 + 1] -= 12 * dt;
      positions[i * 3] += velocities[i * 3] * dt;
      positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
      positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
      if (positions[i * 3 + 1] < 0.02) {
        positions[i * 3 + 1] = 0.02;
        velocities[i * 3 + 1] *= -0.3;
        velocities[i * 3 + 2] *= 0.6;
      }
    }
    const geometry = points.current?.geometry;
    if (geometry) {
      geometry.attributes.position.needsUpdate = true;
    }
    if (points.current) {
      const material = points.current.material as THREE.PointsMaterial;
      material.opacity = Math.max(0, life.current / LIFE);
    }
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} usage={THREE.DynamicDrawUsage} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={0.34}
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
