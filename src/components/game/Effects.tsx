'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { fx } from '@/utils/fxBus';

const COUNT = 64;
const LIFE = 0.65;
const SMOKE_COUNT = 26;
const SMOKE_LIFE = 0.9;

/** Collision sparks + a soft smoke puff. One CPU particle system each, one draw call each. */
export function Effects() {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => new Float32Array(COUNT * 3), []);
  const velocities = useMemo(() => new Float32Array(COUNT * 3), []);
  const life = useRef(0);

  const smoke = useRef<THREE.Points>(null);
  const smokePositions = useMemo(() => new Float32Array(SMOKE_COUNT * 3), []);
  const smokeVelocities = useMemo(() => new Float32Array(SMOKE_COUNT * 3), []);
  const smokeLife = useRef(0);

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

  const smokeTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(228,232,238,0.9)');
      g.addColorStop(0.55, 'rgba(196,202,212,0.42)');
      g.addColorStop(1, 'rgba(180,188,200,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);

    // Nothing to animate: leaving early skips both position-buffer uploads.
    // They used to run every frame for the whole game even with no impact.
    if (fx.spark <= 0 && life.current <= 0 && fx.smoke <= 0 && smokeLife.current <= 0) {
      return;
    }

    // Sparks.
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
    } else if (life.current > 0) {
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
      if (geometry) geometry.attributes.position.needsUpdate = true;
      if (points.current) {
        const material = points.current.material as THREE.PointsMaterial;
        material.opacity = Math.max(0, life.current / LIFE);
      }
    }

    // Smoke puff from the impact point.
    if (fx.smoke > 0) {
      fx.smoke = 0;
      smokeLife.current = SMOKE_LIFE;
      for (let i = 0; i < SMOKE_COUNT; i++) {
        smokePositions[i * 3] = fx.smokeX + (Math.random() - 0.5) * 1.5;
        smokePositions[i * 3 + 1] = 0.3 + Math.random() * 0.5;
        smokePositions[i * 3 + 2] = fx.smokeZ + 0.8 + (Math.random() - 0.5) * 0.8;
        smokeVelocities[i * 3] = (Math.random() - 0.5) * 1.8;
        smokeVelocities[i * 3 + 1] = 0.7 + Math.random() * 1.2;
        smokeVelocities[i * 3 + 2] = 0.4 + Math.random() * 0.9;
      }
      if (smoke.current) {
        (smoke.current.material as THREE.PointsMaterial).opacity = 0.62;
        smoke.current.geometry.attributes.position.needsUpdate = true;
      }
    } else if (smokeLife.current > 0) {
      smokeLife.current -= dt;
      for (let i = 0; i < SMOKE_COUNT; i++) {
        smokeVelocities[i * 3 + 1] += 0.8 * dt;
        smokePositions[i * 3] += smokeVelocities[i * 3] * dt;
        smokePositions[i * 3 + 1] += smokeVelocities[i * 3 + 1] * dt;
        smokePositions[i * 3 + 2] += smokeVelocities[i * 3 + 2] * dt;
      }
      const geometry = smoke.current?.geometry;
      if (geometry) geometry.attributes.position.needsUpdate = true;
      if (smoke.current) {
        const material = smoke.current.material as THREE.PointsMaterial;
        material.opacity = Math.max(0, 0.62 * (smokeLife.current / SMOKE_LIFE));
      }
    }
  });

  return (
    <>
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

      <points ref={smoke} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[smokePositions, 3]}
            usage={THREE.DynamicDrawUsage}
          />
        </bufferGeometry>
        <pointsMaterial
          map={smokeTexture}
          size={1.15}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
    </>
  );
}
