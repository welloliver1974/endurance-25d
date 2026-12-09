'use client';

import { useFrame, useLoader } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { playerTint } from '@/game/palette';
import { createGlowTexture, createSoftRadial } from '@/utils/textures';
import { sim } from '@/utils/simBus';
import { fx } from '@/utils/fxBus';
import { calculateTurnDirection } from '@/game/v2-lighting';

const SPRITE_ORDER = ['/sprites/player-car.png', '/sprites/player-car-left.png', '/sprites/player-car-right.png'];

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

  const shadowTexture = useMemo(() => createSoftRadial('rgba(0,0,0,0.65)'), []);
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

  const currentSprite = useRef(0);

  useFrame((state) => {
    if (!car.current || !material.current) return;
    const t = state.clock.elapsedTime;
    const speedRatio = Math.min(1, sim.speedKmh / 255);
    const bob = Math.sin(t * 9.5) * 0.018 * speedRatio;

    car.current.position.set(sim.playerX, 0.88 + bob, 0);
    car.current.rotation.z = -sim.playerVelX * 0.018;
    car.current.rotation.y = -sim.playerVelX * 0.01;

    const tint = playerTint(sim.light);
    material.current.color.setScalar(tint);

    let want = 0;
    if (sim.status === 'playing' && sim.speedKmh > 25) {
      if (sim.playerVelX < -0.55) want = 1;
      else if (sim.playerVelX > 0.55) want = 2;
    }
    if (want !== currentSprite.current) {
      currentSprite.current = want;
      material.current.map = textures[want];
    }

    if (shadow.current) {
      shadow.current.position.set(sim.playerX, 0.045, 0.62);
      shadow.current.scale.set(2.55, 1.2, 1);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.3;
    }

    const night = Math.max(0, sim.light - 0.85);
    if (beam.current && beamMaterial.current) {
      beam.current.position.set(sim.playerX, 0.055, -9);
      beam.current.visible = night > 0.12;
      beamMaterial.current.opacity = Math.min(0.5, night * 0.32);
    }

    if (tailMaterial.current) {
      tailMaterial.current.opacity = Math.min(0.95, night * 0.85);
    }
    const tailVisible = night > 0.12;
    for (const tail of [tailLeft.current, tailRight.current]) {
      if (!tail) continue;
      tail.visible = tailVisible;
    }
    if (tailLeft.current) {
      tailLeft.current.position.set(sim.playerX - 0.58, 0.7, 0.28);
      // Dynamic rear taillights that pulse based on curve
      tail.material.opacity = tailVisible ? 0.95 * (1 + sim.curve * 0.2) : 0;
    }
    if (tailRight.current) {
      tailRight.current.position.set(sim.playerX + 0.58, 0.7, 0.28);
      // Dynamic rear taillights that pulse based on curve
      tailRight.material.opacity = tailVisible ? 0.95 * (1 + sim.curve * 0.2) : 0;
    }
  });

  return (
    <group name="player">
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} material={shadowMaterial}>
        <planeGeometry args={[1, 1]} />
      </mesh>

      <mesh ref={car} position={[0, 0.88, 0]}>
        <planeGeometry args={[2.7, 2.05]} />
        <meshBasicMaterial
          ref={material}
          map={textures[0]}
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
