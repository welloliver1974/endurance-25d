'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mulberry32 } from '@/game/random';
import { biomeFor } from '@/game/biomes';
import { paletteFor } from '@/game/palette';
import { createCloudTexture, createGlowTexture, createSkylineTexture } from '@/utils/textures';
import { sim } from '@/utils/simBus';

export function Sky() {
  const scene = useThree((state) => state.scene);

  const sky = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return { canvas, ctx, texture };
  }, []);

  const glow = useMemo(() => createGlowTexture('rgba(255,246,216,1)', 'rgba(255,196,107,0)'), []);
  const cloudTexture = useMemo(() => createCloudTexture(), []);
  const skyline = useMemo(() => createSkylineTexture(mulberry32(4242)), []);

  const starTexture = useMemo(
    () => createGlowTexture('rgba(255,255,255,1)', 'rgba(220,235,255,0)'),
    []
  );
  const starGeometry = useMemo(() => {
    const rand = mulberry32(20260214);
    const count = 320;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 360;
      positions[i * 3 + 1] = 16 + rand() * 116;
      positions[i * 3 + 2] = -200 - rand() * 90;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, []);

  const sun = useRef<THREE.Sprite>(null);
  const sunMaterial = useRef<THREE.SpriteMaterial>(null);
  const clouds = useRef<THREE.Group>(null);
  const cloudMaterial = useRef<THREE.SpriteMaterial>(null);
  const starMaterial = useRef<THREE.PointsMaterial>(null);
  const skylineMesh = useRef<THREE.Mesh>(null);
  const skylineMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const lastLight = useRef(-1);

  const cloudData = useMemo(() => {
    const rand = mulberry32(9001);
    return Array.from({ length: 9 }, (_, i) => ({
      x: -150 + i * 36 + rand() * 24,
      y: 38 + rand() * 34,
      z: -175 - rand() * 20,
      scale: 28 + rand() * 30,
    }));
  }, []);

  useEffect(() => {
    scene.background = sky.texture;
    skyline.wrapS = THREE.RepeatWrapping;
    skyline.repeat.x = 1.4;
    return () => {
      if (scene.background === sky.texture) scene.background = null;
    };
  }, [scene, sky, skyline]);

  useFrame((state) => {
    if (Math.abs(sim.light - lastLight.current) > 0.015) {
      lastLight.current = sim.light;
      const biome = biomeFor(sim.day, sim.mode);
      const palette = paletteFor(sim.light, biome);
      const light = sim.light;
      const gradient = sky.ctx.createLinearGradient(0, 0, 0, 256);
      gradient.addColorStop(0, palette.skyTop);
      gradient.addColorStop(light > 1 ? 0.58 : 0.5, palette.skyMid);
      gradient.addColorStop(0.82, palette.skyHaze);
      gradient.addColorStop(1, palette.skyBottom);
      sky.ctx.fillStyle = gradient;
      sky.ctx.fillRect(0, 0, 2, 256);
      sky.texture.needsUpdate = true;

      if (sunMaterial.current) sunMaterial.current.color.set(palette.sun);
      if (cloudMaterial.current) {
        cloudMaterial.current.color.set(palette.cloud);
        cloudMaterial.current.opacity = Math.max(0.1, 0.55 - Math.min(1, light) * 0.4);
      }
      if (skylineMaterial.current) {
        skylineMaterial.current.opacity = sim.city ? 0.92 : 0;
      }
    }

    const starFade = Math.min(1, Math.max(0, (sim.light - 1.02) / 0.55));
    if (starMaterial.current) {
      starMaterial.current.opacity = starFade * (0.82 + Math.sin(state.clock.elapsedTime * 1.6) * 0.14);
    }

    if (sun.current) {
      const light = sim.light;
      const dayY = 44;
      const sunsetY = 13;
      const nightY = 50;
      const y =
        light <= 1
          ? dayY + (sunsetY - dayY) * light
          : sunsetY + (nightY - sunsetY) * (light - 1);
      const x = light <= 1 ? 52 - 44 * light : 8 - 64 * (light - 1);
      sun.current.position.set(x, y, -186);
      const scale = light < 1 ? 20 : light < 1.6 ? 40 : 15;
      sun.current.scale.setScalar(scale);
      if (sunMaterial.current) {
        sunMaterial.current.opacity = light < 1 ? 0.9 : light < 1.6 ? 1 : 0.75;
      }
    }

    if (clouds.current) {
      clouds.current.position.x = -((sim.distance * 0.035) % 70);
    }
    if (skylineMesh.current && skylineMaterial.current) {
      skylineMesh.current.visible = sim.city;
      skyline.offset.x = (sim.distance * 0.00012) % 1;
    }
  });

  return (
    <group name="sky">
      <sprite ref={sun} position={[52, 44, -186]}>
        <spriteMaterial
          ref={sunMaterial}
          map={glow}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
          toneMapped={false}
        />
      </sprite>

      <group ref={clouds}>
        {cloudData.map((cloud, i) => (
          <sprite key={i} position={[cloud.x, cloud.y, cloud.z]} scale={[cloud.scale, cloud.scale * 0.55, 1]}>
            <spriteMaterial
              ref={i === 0 ? cloudMaterial : undefined}
              map={cloudTexture}
              transparent
              opacity={0.4}
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </sprite>
        ))}
      </group>

      <points geometry={starGeometry} frustumCulled={false}>
        <pointsMaterial
          ref={starMaterial}
          map={starTexture}
          color="#E8F1FF"
          size={2.6}
          sizeAttenuation={false}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
          toneMapped={false}
        />
      </points>

      <mesh ref={skylineMesh} position={[0, 11, -252]} visible={false}>
        <planeGeometry args={[330, 38]} />
        <meshBasicMaterial
          ref={skylineMaterial}
          map={skyline}
          transparent
          opacity={0}
          fog={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
