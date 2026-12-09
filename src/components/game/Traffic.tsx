'use client';

import { useFrame, useLoader } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { engine } from '@/game/engine';
import { opponentTint } from '@/game/palette';
import { TRAFFIC_POOL } from '@/game/constants';
import { curveOffset } from '@/game/road';
import { createGlowTexture, createSoftRadial } from '@/utils/textures';
import { sim } from '@/utils/simBus';
import { DynamicLight } from './DynamicLight';

const CAR_SPRITES = [
  '/sprites/car-red.png',
  '/sprites/car-blue.png',
  '/sprites/car-green.png',
  '/sprites/car-yellow.png',
  '/sprites/car-purple.png',
];

export function Traffic() {
  const loaded = useLoader(THREE.TextureLoader, CAR_SPRITES);
  const textures = useMemo(() => {
    loaded.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
    });
    return loaded;
  }, [loaded]);

  const materials = useMemo(
    () =>
      textures.map(
        (texture) =>
          new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            alphaTest: 0.03,
            depthWrite: false,
            toneMapped: false,
          })
      ),
    [textures]
  );

  const shadowTexture = useMemo(() => createSoftRadial('rgba(0,0,0,0.6)'), []);
  const shadowMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        toneMapped: false,
      }),
    [shadowTexture]
  );

  const tailTexture = useMemo(
    () => createGlowTexture('rgba(255,70,52,1)', 'rgba(255,10,0,0)'),
    []
  );
  const tailMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: tailTexture,
        color: '#FF3B2A',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [tailTexture]
  );

  const cars = useRef<Array<THREE.Mesh | null>>([]);
  const shadows = useRef<Array<THREE.Mesh | null>>([]);
  const tails = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(() => {
    const tint = opponentTint(sim.light);
    for (const material of materials) material.color.setScalar(tint);

    const night = Math.max(0, sim.light - 1);
    tailMaterial.opacity = Math.min(1, night * 0.95);

    for (let i = 0; i < TRAFFIC_POOL; i++) {
      const mesh = cars.current[i];
      const shadow = shadows.current[i];
      const tail = tails.current[i];
      const car = engine.traffic.cars[i];
      if (!mesh || !car) continue;

      const visible = car.active && car.distanceAhead > -22 && car.distanceAhead < 215;
      if (!visible) {
        mesh.visible = false;
        if (shadow) shadow.visible = false;
        if (tail) tail.visible = false;
        continue;
      }

      const ahead = car.distanceAhead;
      const x = car.x + curveOffset(sim.curve, Math.max(0, ahead));
      const bounce = Math.sin((ahead + sim.distance) * 1.4 + i) * 0.012;

      mesh.visible = true;
      mesh.position.set(x, 0.95 + bounce, -ahead);
      // Post-impact wobble: the shove is visible even before the car merges back.
      mesh.rotation.z =
        car.hitTime > 0 ? Math.sin((0.5 - car.hitTime) * 46 + i) * 0.17 * Math.min(1, car.hitTime * 3) : 0;
      const wanted = materials[car.color % materials.length];
      if (wanted && mesh.material !== wanted) mesh.material = wanted;

      if (shadow) {
        shadow.visible = true;
        shadow.position.set(x, 0.042, -ahead + 0.75);
      }
      if (tail) {
        // Dynamic rear lights based on darkness
        const night = Math.max(0, sim.light - 1);
        const intensity = Math.min(1, night * 0.95 * (1 + Math.abs(sim.curve) * 0.2));
        const tailMat = tail.material as THREE.MeshBasicMaterial;
        tailMat.opacity = intensity;
        tail.position.set(x, 0.78, -ahead + 0.32);
        // Add bright red taillight glow to show identity
        tailMat.color.setScalar(Math.min(1.5, intensity));
      }
    }
  });

  return (
    <group name="traffic">
      {Array.from({ length: TRAFFIC_POOL }, (_, i) => (
        <group key={i}>
          {/* Shadow */}
          <mesh
            ref={(node) => {
              shadows.current[i] = node;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[2.35, 1.15, 1]}
            material={shadowMaterial}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>

          {/* Car body */}
          <mesh
            ref={(node) => {
              cars.current[i] = node;
            }}
            visible={false}
            material={materials[0]}
          >
            <planeGeometry args={[2.45, 1.95]} />
          </mesh>

          {/* Dynamic light for each traffic car */}
          <DynamicLight
            key={`traffic-${i}`}
            position={[
              cars.current[i]?.position.x || 0,
              1.2,
              (cars.current[i]?.position.z || 0) - 10,
            ]}
            intensity={1.1}
            color={new THREE.Color('#FF6B4A')}
            curve={sim.curve || 0}
            turnDirection={0}
            surface={'road'}
            animationScale={1.5}
            showSpotlight={false}
          />

          {/* Rear taillights */}
          <mesh
            ref={(node) => {
              tails.current[i] = node;
            }}
            visible={false}
            material={tailMaterial}
          >
            <planeGeometry args={[1.85, 0.55]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
