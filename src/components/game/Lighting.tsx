'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { biomeFor } from '@/game/biomes';
import { sim } from '@/utils/simBus';

const DUSK_AMBIENT = new THREE.Color('#FFD2B8');
const NIGHT_AMBIENT = new THREE.Color('#8FA8D8');
const DUSK_DIR = new THREE.Color('#FF9E6B');
const NIGHT_DIR = new THREE.Color('#7E9BD6');

export function Lighting() {
  const ambient = useRef<THREE.AmbientLight>(null);
  const directional = useRef<THREE.DirectionalLight>(null);
  const hemisphere = useRef<THREE.HemisphereLight>(null);
  const temp = useMemo(() => new THREE.Color(), []);
  const dayAmbient = useMemo(() => new THREE.Color(), []);
  const dayDir = useMemo(() => new THREE.Color(), []);
  const hemiSky = useMemo(() => new THREE.Color(), []);
  const hemiGround = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const light = Math.min(2, sim.light);
    const biome = biomeFor(sim.day, sim.mode);
    dayAmbient.set(biome.light.ambient);
    dayDir.set(biome.light.dir);
    hemiSky.set(biome.light.hemiSky);
    hemiGround.set(biome.light.hemiGround);

    if (ambient.current) {
      if (light <= 1) temp.copy(dayAmbient).lerp(DUSK_AMBIENT, light);
      else temp.copy(DUSK_AMBIENT).lerp(NIGHT_AMBIENT, light - 1);
      ambient.current.color.copy(temp);
      ambient.current.intensity = 1.45 - light * 0.55;
    }
    if (directional.current) {
      if (light <= 1) temp.copy(dayDir).lerp(DUSK_DIR, light);
      else temp.copy(DUSK_DIR).lerp(NIGHT_DIR, light - 1);
      directional.current.color.copy(temp);
      directional.current.intensity = 1.22 - light * 0.72;
      directional.current.position.set(30 - light * 24, 54 - light * 10, 16);
    }
    if (hemisphere.current) {
      hemisphere.current.color.copy(hemiSky);
      hemisphere.current.groundColor.copy(hemiGround);
      hemisphere.current.intensity = 0.58 - light * 0.12;
    }
  });

  return (
    <>
      <ambientLight ref={ambient} intensity={1.45} color="#FFF4E4" />
      <directionalLight ref={directional} position={[30, 54, 16]} intensity={1.2} color="#FFF0D2" />
      <hemisphereLight ref={hemisphere} args={['#C5E9FF', '#3E6B3A', 0.58]} />
    </>
  );
}
