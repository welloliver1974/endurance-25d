'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DRAW_DISTANCE, ROAD_HALF_WIDTH } from '@/game/constants';
import { biomeFor } from '@/game/biomes';
import { mulberry32 } from '@/game/random';
import { curveOffset } from '@/game/road';
import {
  createFoamTexture,
  createGlowTexture,
  createSailTexture,
  createSandTexture,
  createSunPathTexture,
  createWaterTexture,
} from '@/utils/textures';
import { sim } from '@/utils/simBus';

const ROW_LENGTH = 2;
const ROWS = 140;
const BEHIND = 12;
const SPAN = ROWS * ROW_LENGTH;
const WRAP = 340;

const BEACH_INNER = ROAD_HALF_WIDTH + 1.2;
const BEACH_OUTER = ROAD_HALF_WIDTH + 15;
const WET_SAND = BEACH_OUTER - 2.6;
const OCEAN_OUTER = ROAD_HALF_WIDTH + 420;
const COAST_SIDE = 1;

interface Ribbon {
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
  colors: Float32Array | null;
}

function buildRibbon(acrossTiles: number, vScale: number, gradient?: [string, string]): Ribbon {
  const positions = new Float32Array(ROWS * 2 * 3);
  const colors = gradient ? new Float32Array(ROWS * 2 * 3) : null;
  const uvs = new Float32Array(ROWS * 2 * 2);
  const indices: number[] = [];
  for (let i = 0; i < ROWS - 1; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  for (let i = 0; i < ROWS; i++) {
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = (i * ROW_LENGTH) / vScale;
    uvs[i * 4 + 2] = acrossTiles;
    uvs[i * 4 + 3] = (i * ROW_LENGTH) / vScale;
  }
  if (colors && gradient) {
    const inner = new THREE.Color(gradient[0]);
    const outer = new THREE.Color(gradient[1]);
    for (let i = 0; i < ROWS; i++) {
      const o = i * 6;
      colors[o] = inner.r;
      colors[o + 1] = inner.g;
      colors[o + 2] = inner.b;
      colors[o + 3] = outer.r;
      colors[o + 4] = outer.g;
      colors[o + 5] = outer.b;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -SPAN / 2), SPAN);
  return { geometry, positions, colors };
}

function updateRibbon(
  ribbon: Ribbon,
  curve: number,
  inner: number,
  outer: number,
  yInner: number,
  yOuter: number
): void {
  for (let i = 0; i < ROWS; i++) {
    const z = BEHIND - i * ROW_LENGTH;
    const ahead = Math.max(0, -z);
    const offset = curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
    const o = i * 6;
    ribbon.positions[o] = offset + inner;
    ribbon.positions[o + 1] = yInner;
    ribbon.positions[o + 2] = z;
    ribbon.positions[o + 3] = offset + outer;
    ribbon.positions[o + 4] = yOuter;
    ribbon.positions[o + 5] = z;
  }
  ribbon.geometry.attributes.position.needsUpdate = true;
}

function wrapAhead(ahead: number, distance: number): number {
  return (((ahead - distance) % WRAP) + WRAP) % WRAP;
}

interface BoatData {
  ahead: number;
  lateral: number;
  scale: number;
  tint: number;
}

interface PalmData {
  ahead: number;
  lateral: number;
  height: number;
  rot: number;
}

interface RockData {
  ahead: number;
  lateral: number;
  scale: number;
  rot: number;
}

const PALMS: PalmData[] = [
  { ahead: 14, lateral: 11, height: 5.2, rot: 0.3 },
  { ahead: 34, lateral: 17, height: 6.4, rot: 1.2 },
  { ahead: 58, lateral: 13, height: 4.8, rot: 2.1 },
  { ahead: 84, lateral: 18, height: 6.8, rot: 0.8 },
  { ahead: 108, lateral: 15, height: 5.6, rot: 2.8 },
  { ahead: 132, lateral: 12, height: 4.6, rot: 1.7 },
  { ahead: 158, lateral: 17.5, height: 6.2, rot: 0.2 },
  { ahead: 184, lateral: 14, height: 5.4, rot: 2.4 },
  { ahead: 208, lateral: 18, height: 7.0, rot: 1.1 },
  { ahead: 232, lateral: 15.5, height: 5.8, rot: 0.6 },
  { ahead: 256, lateral: 11.5, height: 4.7, rot: 2.9 },
  { ahead: 280, lateral: 17, height: 6.6, rot: 1.5 },
  { ahead: 304, lateral: 14, height: 5.2, rot: 0.9 },
  { ahead: 328, lateral: 18, height: 7.2, rot: 2.2 },
];

const BOATS: BoatData[] = [
  { ahead: 74, lateral: 30, scale: 2.2, tint: 0 },
  { ahead: 152, lateral: 54, scale: 2.8, tint: 1 },
  { ahead: 232, lateral: 40, scale: 2.4, tint: 2 },
  { ahead: 302, lateral: 72, scale: 3.1, tint: 0 },
];

const UMBRELLAS = 11;

interface GullData {
  ahead: number;
  lateral: number;
  height: number;
  phase: number;
}

const GULLS: GullData[] = [
  { ahead: 26, lateral: 24, height: 6.5, phase: 0.2 },
  { ahead: 64, lateral: 38, height: 8.2, phase: 1.1 },
  { ahead: 118, lateral: 30, height: 7.0, phase: 2.3 },
  { ahead: 176, lateral: 46, height: 9.0, phase: 0.8 },
  { ahead: 244, lateral: 34, height: 7.6, phase: 1.9 },
  { ahead: 306, lateral: 52, height: 8.8, phase: 2.7 },
];

export function Coast() {
  const group = useRef<THREE.Group>(null);
  const boatGroup = useRef<THREE.Group>(null);
  const lighthouse = useRef<THREE.Group>(null);
  const sunPath = useRef<THREE.Mesh>(null);
  const sunMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const foamMaterialA = useRef<THREE.MeshBasicMaterial>(null);
  const foamMaterialB = useRef<THREE.MeshBasicMaterial>(null);
  const foamMaterialC = useRef<THREE.MeshBasicMaterial>(null);
  const gullGroup = useRef<THREE.Group>(null);

  const beach = useMemo(() => buildRibbon(6, 8), []);
  const wetSand = useMemo(() => buildRibbon(2, 6), []);
  const ocean = useMemo(
    () => buildRibbon(26, 16, ['#8FE8DA', '#38799A']),
    []
  );
  const foamA = useMemo(() => buildRibbon(1, 4), []);
  const foamB = useMemo(() => buildRibbon(1, 5), []);
  const foamC = useMemo(() => buildRibbon(1, 7), []);

  const sandTexture = useMemo(() => createSandTexture(), []);
  const waterTexture = useMemo(() => createWaterTexture(), []);
  const foamTexture = useMemo(() => createFoamTexture(), []);
  const foamTextureB = useMemo(() => {
    const texture = createFoamTexture();
    texture.offset.set(0.31, 0.57);
    return texture;
  }, []);
  const foamTextureC = useMemo(() => {
    const texture = createFoamTexture();
    texture.offset.set(0.63, 0.12);
    return texture;
  }, []);
  const sunTexture = useMemo(() => createSunPathTexture(), []);
  const sailTexture = useMemo(() => createSailTexture(), []);
  const lighthouseGlow = useMemo(
    () => createGlowTexture('rgba(255,240,190,1)', 'rgba(255,196,90,0)'),
    []
  );
  const palmTrunkMesh = useRef<THREE.InstancedMesh>(null);
  const palmFrondMesh = useRef<THREE.InstancedMesh>(null);
  const umbrellaCanopy = useRef<THREE.InstancedMesh>(null);
  const umbrellaPole = useRef<THREE.InstancedMesh>(null);
  const shoreRocks = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const palmTop = useMemo(() => new THREE.Object3D(), []);

  const umbrellaData = useMemo(() => {
    const rand = mulberry32(811);
    return Array.from({ length: UMBRELLAS }, (_, i) => ({
      ahead: (i / UMBRELLAS) * WRAP + rand() * 18,
      lateral: 8 + rand() * 8.5,
      color: i % 4,
    }));
  }, []);

  const rockData = useMemo(() => {
    const rand = mulberry32(733);
    return Array.from({ length: 12 }, (_, i) => ({
      ahead: (i / 12) * WRAP + rand() * 16,
      lateral: BEACH_OUTER - 2.4 + rand() * 3.6,
      scale: 0.5 + rand() * 1.4,
      rot: rand() * Math.PI,
    })) as RockData[];
  }, []);

  useEffect(() => {
    const green = ['#2F8A4A', '#3A9B52', '#267A40', '#45A85B'];
    const rand = mulberry32(912);
    if (palmFrondMesh.current) {
      const color = new THREE.Color();
      for (let i = 0; i < PALMS.length * 6; i++) {
        palmFrondMesh.current.setColorAt(
          i,
          color.set(green[Math.floor(rand() * green.length)])
        );
      }
      if (palmFrondMesh.current.instanceColor) palmFrondMesh.current.instanceColor.needsUpdate = true;
    }
    if (palmTrunkMesh.current) {
      const color = new THREE.Color();
      for (let i = 0; i < PALMS.length; i++) {
        palmTrunkMesh.current.setColorAt(i, color.set(i % 2 ? '#7A563A' : '#6A4A32'));
      }
      if (palmTrunkMesh.current.instanceColor) palmTrunkMesh.current.instanceColor.needsUpdate = true;
    }
    if (umbrellaCanopy.current) {
      const colors = ['#E4574A', '#F2C41C', '#3F8FB5', '#F4F1E8'];
      const color = new THREE.Color();
      for (let i = 0; i < UMBRELLAS; i++) {
        umbrellaCanopy.current.setColorAt(i, color.set(colors[umbrellaData[i].color]));
      }
      if (umbrellaCanopy.current.instanceColor) umbrellaCanopy.current.instanceColor.needsUpdate = true;
    }
    if (shoreRocks.current) {
      const color = new THREE.Color();
      for (let i = 0; i < rockData.length; i++) {
        shoreRocks.current.setColorAt(i, color.set(i % 2 ? '#8E8A7C' : '#7A776B'));
      }
      if (shoreRocks.current.instanceColor) shoreRocks.current.instanceColor.needsUpdate = true;
    }
  }, [umbrellaData, rockData]);

  useFrame((state) => {
    const biome = biomeFor(sim.day, sim.mode);
    const curve = sim.curve;
    const distance = sim.distance;
    const light = sim.light;
    const time = state.clock.elapsedTime;
    const visible = biome.coast;
    if (group.current) group.current.visible = visible;
    if (boatGroup.current) boatGroup.current.visible = visible;
    if (lighthouse.current) lighthouse.current.visible = visible;
    if (!visible) return;

    const coastSign = biome.coastSide;

    updateRibbon(beach, curve, coastSign * BEACH_INNER, coastSign * BEACH_OUTER, 0.008, -0.06);
    updateRibbon(wetSand, curve, coastSign * WET_SAND, coastSign * (BEACH_OUTER + 0.6), 0.003, -0.065);
    updateRibbon(ocean, curve, coastSign * BEACH_OUTER, coastSign * OCEAN_OUTER, -0.04, -0.04);
    updateRibbon(foamA, curve, coastSign * (BEACH_OUTER - 1.1), coastSign * (BEACH_OUTER + 0.9), -0.03, -0.034);
    updateRibbon(foamB, curve, coastSign * (BEACH_OUTER + 4.2), coastSign * (BEACH_OUTER + 5.4), -0.036, -0.039);
    updateRibbon(foamC, curve, coastSign * (BEACH_OUTER + 11.5), coastSign * (BEACH_OUTER + 12.7), -0.038, -0.041);

    sandTexture.offset.y = (distance / 8) % 1;
    waterTexture.offset.y = (distance / 16) % 1;
    waterTexture.offset.x = time * 0.004;
    foamTexture.offset.y = (distance / 4) % 1;
    foamTexture.offset.x = time * 0.012;
    foamTextureB.offset.y = (distance / 5 + 0.4) % 1;
    foamTextureB.offset.x = 0.37 + time * 0.008;
    foamTextureC.offset.y = (distance / 7 + 0.7) % 1;
    foamTextureC.offset.x = 0.63 + time * 0.005;

    if (foamMaterialA.current) {
      foamMaterialA.current.opacity = 0.55 + Math.sin(time * 1.6) * 0.14;
    }
    if (foamMaterialB.current) {
      foamMaterialB.current.opacity = 0.22 + Math.sin(time * 1.1 + 1.7) * 0.1;
    }
    if (foamMaterialC.current) {
      foamMaterialC.current.opacity = 0.12 + Math.sin(time * 0.8 + 3.1) * 0.05;
    }

    // Lighthouse on the shore, just off the sand.
    if (lighthouse.current) {
      const ahead = wrapAhead(146, distance);
      const x = coastSign * (BEACH_OUTER - 1.2) + curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
      lighthouse.current.position.set(x, -0.02, -ahead);
      lighthouse.current.visible = ahead < 310;
    }

    if (sunPath.current && sunMaterial.current) {
      sunPath.current.position.set(coastSign * (BEACH_OUTER + 30), 0.06, -130);
      sunMaterial.current.opacity = Math.max(0, 1 - Math.min(1, light)) * 0.34;
      sunTexture.offset.y = (time * 0.015) % 1;
      sunTexture.offset.x = Math.sin(time * 0.25) * 0.08;
    }

    // Seagulls circling over the sand.
    if (gullGroup.current) {
      for (let i = 0; i < GULLS.length; i++) {
        const gull = GULLS[i];
        const child = gullGroup.current.children[i] as THREE.Group | undefined;
        if (!child) continue;
        const ahead = wrapAhead(gull.ahead, distance * 0.85);
        const x =
          coastSign * gull.lateral +
          curveOffset(curve, Math.min(DRAW_DISTANCE, ahead)) * 0.7;
        child.position.set(x, gull.height + Math.sin(time * 0.7 + gull.phase) * 0.5, -ahead);
        const flap = Math.sin(time * 6 + gull.phase) * 0.55;
        const left = child.children[0] as THREE.Group | undefined;
        const right = child.children[1] as THREE.Group | undefined;
        if (left) left.rotation.z = 0.25 + flap;
        if (right) right.rotation.z = -0.25 - flap;
      }
    }

    // Sailboats drift along the water.
    if (boatGroup.current) {
      for (let i = 0; i < BOATS.length; i++) {
        const boat = BOATS[i];
        const child = boatGroup.current.children[i] as THREE.Group | undefined;
        if (!child) continue;
        const ahead = wrapAhead(boat.ahead, distance);
        const x = coastSign * boat.lateral + curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
        child.position.set(x, -0.03 + Math.sin(time * 1.2 + i * 1.7) * 0.06, -ahead);
        child.rotation.z = Math.sin(time * 0.9 + i) * 0.035;
        child.rotation.y = Math.sin(time * 0.4 + i * 2) * 0.08;
        child.scale.setScalar(boat.scale);
        child.visible = ahead < 330;
      }
    }

    // Palms along the sand.
    for (let i = 0; i < PALMS.length; i++) {
      const palm = PALMS[i];
      const ahead = wrapAhead(palm.ahead, distance);
      const x = coastSign * palm.lateral + curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
      const z = -ahead;

      if (palmTrunkMesh.current) {
        dummy.position.set(x, palm.height / 2, z);
        dummy.rotation.set(0, palm.rot, 0);
        dummy.scale.set(1, palm.height, 1);
        dummy.updateMatrix();
        palmTrunkMesh.current.setMatrixAt(i, dummy.matrix);
      }

      if (palmFrondMesh.current) {
        for (let f = 0; f < 6; f++) {
          const angle = (f / 6) * Math.PI * 2 + palm.rot;
          palmTop.position.set(
            x + Math.cos(angle) * 1.05,
            palm.height + 0.15,
            z + Math.sin(angle) * 1.05
          );
          palmTop.rotation.set(0, -angle, -0.3);
          palmTop.scale.set(2.15, 0.09, 0.55);
          palmTop.updateMatrix();
          palmFrondMesh.current.setMatrixAt(i * 6 + f, palmTop.matrix);
        }
      }
    }
    if (palmTrunkMesh.current) palmTrunkMesh.current.instanceMatrix.needsUpdate = true;
    if (palmFrondMesh.current) palmFrondMesh.current.instanceMatrix.needsUpdate = true;

    // Beach umbrellas.
    for (let i = 0; i < UMBRELLAS; i++) {
      const item = umbrellaData[i];
      const ahead = wrapAhead(item.ahead, distance);
      const x = coastSign * item.lateral + curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
      const z = -ahead;
      if (umbrellaPole.current) {
        dummy.position.set(x, 0.85, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        umbrellaPole.current.setMatrixAt(i, dummy.matrix);
      }
      if (umbrellaCanopy.current) {
        dummy.position.set(x, 1.82, z);
        dummy.rotation.set(0, item.ahead, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        umbrellaCanopy.current.setMatrixAt(i, dummy.matrix);
      }
    }
    if (umbrellaPole.current) umbrellaPole.current.instanceMatrix.needsUpdate = true;
    if (umbrellaCanopy.current) umbrellaCanopy.current.instanceMatrix.needsUpdate = true;

    // Dark rocks breaking the waterline.
    if (shoreRocks.current) {
      for (let i = 0; i < rockData.length; i++) {
        const rock = rockData[i];
        const ahead = wrapAhead(rock.ahead, distance);
        dummy.position.set(
          coastSign * rock.lateral + curveOffset(curve, Math.min(DRAW_DISTANCE, ahead)),
          -0.16,
          -ahead
        );
        dummy.rotation.set(0, rock.rot, 0);
        dummy.scale.set(rock.scale, rock.scale * 0.55, rock.scale * 0.8);
        dummy.updateMatrix();
        shoreRocks.current.setMatrixAt(i, dummy.matrix);
      }
      shoreRocks.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={group} name="coast">
      <mesh geometry={beach.geometry} frustumCulled={false}>
        <meshBasicMaterial map={sandTexture} color="#EAD8A8" toneMapped={false} />
      </mesh>

      <mesh geometry={wetSand.geometry} frustumCulled={false}>
        <meshBasicMaterial map={sandTexture} color="#C9B07E" toneMapped={false} />
      </mesh>

      <mesh geometry={ocean.geometry} frustumCulled={false}>
        <meshBasicMaterial
          map={waterTexture}
          vertexColors
          color="#FFFFFF"
          toneMapped={false}
        />
      </mesh>

      <mesh geometry={foamA.geometry} frustumCulled={false}>
        <meshBasicMaterial
          ref={foamMaterialA}
          map={foamTexture}
          color="#F4FCFF"
          transparent
          opacity={0.8}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh geometry={foamB.geometry} frustumCulled={false}>
        <meshBasicMaterial
          ref={foamMaterialB}
          map={foamTextureB}
          color="#F4FCFF"
          transparent
          opacity={0.35}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh geometry={foamC.geometry} frustumCulled={false}>
        <meshBasicMaterial
          ref={foamMaterialC}
          map={foamTextureC}
          color="#F4FCFF"
          transparent
          opacity={0.15}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <group ref={gullGroup}>
        {GULLS.map((gull, i) => (
          <group key={i} position={[gull.lateral, gull.height, -gull.ahead]}>
            <group>
              <mesh position={[-0.42, 0, 0]}>
                <planeGeometry args={[0.85, 0.14]} />
                <meshBasicMaterial color="#F4F7FA" side={THREE.DoubleSide} transparent opacity={0.9} toneMapped={false} />
              </mesh>
            </group>
            <group>
              <mesh position={[0.42, 0, 0]}>
                <planeGeometry args={[0.85, 0.14]} />
                <meshBasicMaterial color="#F4F7FA" side={THREE.DoubleSide} transparent opacity={0.9} toneMapped={false} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      <mesh ref={sunPath} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 175]} />
        <meshBasicMaterial
          ref={sunMaterial}
          map={sunTexture}
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <group ref={boatGroup}>
        {BOATS.map((boat, i) => (
          <group
            key={i}
            position={[boat.lateral, 0, -boat.ahead]}
            scale={boat.scale}
          >
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[2.1, 0.42, 0.78]} />
              <meshLambertMaterial
                color={boat.tint === 0 ? '#F2F4F6' : boat.tint === 1 ? '#D9534A' : '#3F78A8'}
                flatShading
              />
            </mesh>
            <mesh position={[0, 1.28, 0]}>
              <planeGeometry args={[1.75, 2.4]} />
              <meshBasicMaterial
                map={sailTexture}
                transparent
                side={THREE.DoubleSide}
                alphaTest={0.05}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 1.32, 0]}>
              <boxGeometry args={[0.07, 2.7, 0.07]} />
              <meshBasicMaterial color="#EDEAE0" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      <group ref={lighthouse} position={[BEACH_OUTER, 0, -146]}>
        <mesh position={[0, -0.6, 0]} scale={[2.8, 1.2, 2.8]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshLambertMaterial color="#8A8374" flatShading />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <cylinderGeometry args={[0.62, 0.94, 7.2, 8]} />
          <meshLambertMaterial color="#F2F1EA" flatShading />
        </mesh>
        <mesh position={[0, 6, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 1.5, 8]} />
          <meshLambertMaterial color="#C8392F" flatShading />
        </mesh>
        <mesh position={[0, 7.6, 0]}>
          <cylinderGeometry args={[0.45, 0.55, 1, 8]} />
          <meshBasicMaterial color="#FFE6A8" toneMapped={false} />
        </mesh>
        <mesh position={[0, 8.3, 0]}>
          <coneGeometry args={[0.72, 0.72, 8]} />
          <meshLambertMaterial color="#2B313A" flatShading />
        </mesh>
        <sprite position={[0, 7.6, 0]} scale={[4.5, 4.5, 1]}>
          <spriteMaterial
            map={lighthouseGlow}
            color="#FFE1A0"
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
      </group>

      <instancedMesh ref={palmTrunkMesh} args={[undefined, undefined, PALMS.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.1, 0.17, 1, 5]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
      <instancedMesh
        ref={palmFrondMesh}
        args={[undefined, undefined, PALMS.length * 6]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>

      <instancedMesh ref={umbrellaPole} args={[undefined, undefined, UMBRELLAS]} frustumCulled={false}>
        <cylinderGeometry args={[0.035, 0.035, 1.7, 5]} />
        <meshLambertMaterial color="#F0EDE4" flatShading />
      </instancedMesh>
      <instancedMesh
        ref={umbrellaCanopy}
        args={[undefined, undefined, UMBRELLAS]}
        frustumCulled={false}
      >
        <coneGeometry args={[1.25, 0.55, 8]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>

      <instancedMesh ref={shoreRocks} args={[undefined, undefined, 12]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
    </group>
  );
}
