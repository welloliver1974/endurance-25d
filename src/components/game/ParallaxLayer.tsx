/**
 * Parallax layer component for speed visual effects
 * Creates depth-based parallax for enhanced speed perception
 */

'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { sim } from '@/utils/simBus';
import { getSpeedMultiplier, getActiveParallaxType, PARALLAX_LAYERS } from '@/game/v2-parallax';

interface ParallaxLayerProps {
  day: number;
  weather: string;
}

export function ParallaxLayer({ day, weather }: ParallaxLayerProps) {
  const activeType = getActiveParallaxType(day, weather);
  const layerRef = useRef<THREE.Group>(null);

  // Build mesh instances
  const { meshes, geometries, materials } = useMemo(() => {
    const group = new THREE.Group();
    const meshes: THREE.Mesh[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    if (!activeType) return { meshes, geometries, materials };

    const layers = PARALLAX_LAYERS.filter(l => l.type === activeType && l.enabled);

    for (const layer of layers) {
      for (let i = 0; i < layer.density; i++) {
        let geometry: THREE.BufferGeometry;
        let material: THREE.Material;

        switch (layer.type) {
          case 'terrain': {
            geometry = new THREE.PlaneGeometry(40, 30);
            material = new THREE.MeshBasicMaterial({
              color: day === 3 ? 0xffffff : 0x8FA8D8,
              transparent: true,
              opacity: 0.15,
              depthWrite: false,
              side: THREE.DoubleSide,
            });
            break;
          }
          case 'vegetation': {
            // Use cone geometry for pine trees
            geometry = new THREE.ConeGeometry(2, 8, 8);
            material = new THREE.MeshBasicMaterial({
              color: day === 3 ? 0xffffff : 0x2d5a27,
              transparent: true,
              opacity: 0.25,
              depthWrite: false,
            });
            break;
          }
          case 'city': {
            // Building silhouettes
            geometry = new THREE.BoxGeometry(8, 12, 8);
            material = new THREE.MeshBasicMaterial({
              color: 0x1a1a2e,
              transparent: true,
              opacity: 0.3,
              depthWrite: false,
            });
            break;
          }
          default:
            continue;
        }

        const mesh = new THREE.Mesh(geometry, material);

        // Position randomly within layer bounds
        const x = (Math.random() - 0.5) * 80;
        const z = layer.minDistance + Math.random() * (layer.maxDistance - layer.minDistance);
        const y = layer.type === 'terrain' ? 0.05 : layer.type === 'city' ? 6 : 4;

        mesh.position.set(x, y, z);
        mesh.rotation.y = Math.random() * Math.PI;

        meshes.push(mesh);
        geometries.push(geometry);
        materials.push(material);
        group.add(mesh);
      }
    }

    return { meshes, geometries, materials };
  }, [activeType, day]);

  useFrame((state) => {
    if (!activeType || !layerRef.current) return;

    const speedKmh = sim.speedKmh;
    const speedMult = getSpeedMultiplier(speedKmh);
    const dt = state.clock.getDelta();

    // Move all parallax objects based on speed
    const layers = PARALLAX_LAYERS.filter(l => l.type === activeType && l.enabled);

    let meshIndex = 0;
    for (const layer of layers) {
      for (let i = 0; i < layer.density; i++) {
        const mesh = meshes[meshIndex];
        if (!mesh) { meshIndex++; continue; }

        const offset = layer.speedMultiplier * speedMult * dt * 100;

        // Move towards camera
        mesh.position.z += offset;

        // Reset if passed camera
        if (mesh.position.z > 50) {
          const x = (Math.random() - 0.5) * 80;
          const z = layer.minDistance + Math.random() * (layer.maxDistance - layer.minDistance);
          const y = layer.type === 'terrain' ? 0.05 : layer.type === 'city' ? 6 : 4;
          mesh.position.set(x, y, z);
        }

        meshIndex++;
      }
    }
  });

  if (!activeType) return null;

  return (
    <group ref={layerRef} name={`parallax-${activeType}`}>
      {meshes.map((mesh, i) => (
        <primitive key={i} object={mesh} />
      ))}
    </group>
  );
}
