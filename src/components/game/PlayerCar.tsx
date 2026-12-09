'use client';

import { useFrame, useLoader } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { biomeFor } from '@/game/biomes';
import { GUARDRAIL_EDGE } from '@/game/constants';
import { input } from '@/game/input';
import { playerTint } from '@/game/palette';
import { createGlowTexture, createSoftRadial } from '@/utils/textures';
import { fx } from '@/utils/fxBus';
import { sim } from '@/utils/simBus';
import { fx } from '@/utils/fxBus';
import { calculateTurnDirection } from '@/game/v2-lighting';

const SPRITE_ORDER = [
  '/sprites/player-car-s-l2.png',
  '/sprites/player-car-s-l1.png',
  '/sprites/player-car.png',
  '/sprites/player-car-s-r1.png',
  '/sprites/player-car-s-r2.png',
];
const DUST_COUNT = 26;
/**
 * Half-width of the car body actually painted in the sprite (the 2.7 m plane
 * includes transparent margins). Used to keep the whole car inside the rail.
 */
const CAR_BODY_HALF = 1.2;
const CAR_MAX_X = GUARDRAIL_EDGE - CAR_BODY_HALF;
const clampX = (x: number) => Math.min(CAR_MAX_X, Math.max(-CAR_MAX_X, x));

interface DustParticle {
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
}

export function PlayerCar() {
  const loaded = useLoader(THREE.TextureLoader, SPRITE_ORDER);
  const textures = useMemo(() => {
    loaded.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
    });
    return loaded;
  }, [loaded]);

  const car = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const beamMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const tailLeft = useRef<THREE.Mesh>(null);
  const tailRight = useRef<THREE.Mesh>(null);
  const tailMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const dustMesh = useRef<THREE.InstancedMesh>(null);
  const squash = useRef(0);
  const lastSpark = useRef(0);

  const shadowTexture = useMemo(() => createSoftRadial('rgba(0,0,0,0.65)'), []);
  const dustTexture = useMemo(() => createSoftRadial('rgba(255,255,255,0.85)'), []);
  const beamTexture = useMemo(
    () => createGlowTexture('rgba(255,244,205,0.95)', 'rgba(255,214,140,0)'),
    []
  );
  const redTexture = useMemo(
    () => createGlowTexture('rgba(255,90,70,1)', 'rgba(255,20,0,0)'),
    []
  );

  const shadowMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        toneMapped: false,
      }),
    [shadowTexture]
  );
  const dustMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: dustTexture,
        color: '#D6C496',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        toneMapped: false,
      }),
    [dustTexture]
  );
  const tailRed = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: redTexture,
        color: '#FF4A32',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [redTexture]
  );

  const dust = useMemo<DustParticle[]>(
    () => Array.from({ length: DUST_COUNT }, () => ({ life: 0, maxLife: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: 1 })),
    []
  );
  const dustCursor = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const currentSprite = useRef(2);
  /** Smoothed steering (-1..1) driving only the front-wheel pose. */
  const steerSmooth = useRef(0);

  useFrame((state, delta) => {
    if (!car.current || !material.current) return;
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    const speedRatio = Math.min(1, sim.speedKmh / 255);
    const bob = Math.sin(t * 9.5) * 0.018 * speedRatio;
    const braking = input.state.brake > 0.05;

    // The car is a flat sprite: the body NEVER rotates or stretches with the
    // steering. Only the front-wheel pose changes (see below), and the whole
    // car is kept inside the guardrail.
    const carX = clampX(sim.playerX);

    // A short squash after a hit, decaying over ~0.25 s.
    if (fx.collision > 0.5 && lastSpark.current <= 0.5) squash.current = 1;
    lastSpark.current = fx.collision;
    squash.current = Math.max(0, squash.current - dt * 4);
    const squashY = 1 - squash.current * 0.06;
    const squashX = 1 + squash.current * 0.04;
    car.current.scale.set(squashX, squashY, 1);

    car.current.position.set(carX, 0.88 + bob, 0);

    const tint = playerTint(sim.light);
    material.current.color.setScalar(tint);

    // Front wheels only: the five poses share the exact same body; only the
    // small front wheels angle with the (smoothed) steering input, so turning
    // the wheel never turns or deforms the whole car.
    const steerTarget =
      sim.status === 'playing' && sim.speedKmh > 25
        ? Math.max(-1, Math.min(1, input.state.steer))
        : 0;
    const steerStep = 3.2 * dt;
    if (steerSmooth.current < steerTarget) {
      steerSmooth.current = Math.min(steerTarget, steerSmooth.current + steerStep);
    } else if (steerSmooth.current > steerTarget) {
      steerSmooth.current = Math.max(steerTarget, steerSmooth.current - steerStep);
    }
    if (Math.abs(steerTarget) < 0.05 && Math.abs(steerSmooth.current) < 0.08) {
      steerSmooth.current = 0;
    }
    const pose = Math.max(0, Math.min(4, Math.round(((steerSmooth.current + 1) / 2) * 4)));
    if (pose !== currentSprite.current) {
      currentSprite.current = pose;
      material.current.map = textures[pose];
    }

    if (shadow.current) {
      shadow.current.position.set(carX, 0.045, 0.62);
      shadow.current.scale.set(2.3, 1.2 * (1 + speedRatio * 0.55), 1);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.3;
    }

    const night = Math.max(0, sim.light - 0.85);
    if (beam.current && beamMaterial.current) {
      beam.current.position.set(carX, 0.055, -9);
      beam.current.visible = night > 0.12;
      beamMaterial.current.opacity = Math.min(0.5, night * 0.32);
    }

    // Tail lights: dim glow at night, bright when braking (also by day).
    if (tailMaterial.current) {
      const base = night > 0.12 ? Math.min(0.95, night * 0.85) : 0;
      // V2: dynamic taillights pulse on curves. Kept on the SHARED material
      // (both lamps use `tailRed`), so a per-lamp write would just fight itself.
      const curvePulse = 1 + Math.min(1, Math.abs(sim.curve)) * 0.2;
      tailMaterial.current.opacity = Math.min(1, Math.max(base, braking ? 0.9 : 0) * curvePulse);
    }
    const tailVisible = (tailMaterial.current?.opacity ?? 0) > 0.03;
    for (const tail of [tailLeft.current, tailRight.current]) {
      if (!tail) continue;
      tail.visible = tailVisible;
    }
    if (tailLeft.current) tailLeft.current.position.set(carX - 0.58, 0.7, 0.28);
    if (tailRight.current) tailRight.current.position.set(carX + 0.58, 0.7, 0.28);

    // Dust / sand kicked up on the shoulder, tinted by the biome.
    const biome = biomeFor(sim.day, sim.mode);
    dustMaterial.color.set(
      biome.coast ? biome.sand : sim.snow > 0.35 ? '#E8EEF2' : biome.ground
    );
    const kicking = sim.offroad && sim.speedKmh > 25 && !sim.paused;
    if (kicking) {
      const spawns = speedRatio > 0.5 ? 2 : 1;
      for (let s = 0; s < spawns; s++) {
        const p = dust[dustCursor.current];
        dustCursor.current = (dustCursor.current + 1) % DUST_COUNT;
        p.life = p.maxLife = 0.55 + Math.random() * 0.35;
        p.x = sim.playerX + (Math.random() - 0.5) * 1.4;
        p.y = 0.12;
        p.z = 1.0 + Math.random() * 0.3;
        p.vx = (Math.random() - 0.5) * 2.2 - sim.playerVelX * 0.3;
        p.vy = 0.8 + Math.random() * 1.4;
        p.vz = 1.6 + Math.random() * 2.2;
        p.scale = 0.5 + Math.random() * 0.7;
      }
    }
    for (let i = 0; i < DUST_COUNT; i++) {
      const p = dust[i];
      if (p.life > 0) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 1.6 * dt;
        p.scale += dt * 1.6;
      }
      const k = p.life > 0 ? Math.max(0, p.life / p.maxLife) : 0;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(k > 0 ? p.scale * (0.5 + k * 0.5) : 0);
      dummy.updateMatrix();
      if (dustMesh.current) dustMesh.current.setMatrixAt(i, dummy.matrix);
    }
    if (dustMesh.current) dustMesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="player">
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} material={shadowMaterial}>
        <planeGeometry args={[1, 1]} />
      </mesh>

      <instancedMesh
        ref={dustMesh}
        args={[undefined, dustMaterial, DUST_COUNT]}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 1]} />
      </instancedMesh>

      <mesh ref={car} position={[0, 0.88, 0]}>
        <planeGeometry args={[2.7, 2.05]} />
        <meshBasicMaterial
          ref={material}
          map={textures[2]}
          transparent
          alphaTest={0.03}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={beam} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <planeGeometry args={[9.5, 20]} />
        <meshBasicMaterial
          ref={beamMaterial}
          map={beamTexture}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={tailLeft} material={tailRed} visible={false}>
        <planeGeometry args={[0.95, 0.45]} />
      </mesh>
      <mesh ref={tailRight} material={tailRed} visible={false}>
        <planeGeometry args={[0.95, 0.45]} />
      </mesh>
    </group>
  );
}
