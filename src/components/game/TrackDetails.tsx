'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DRAW_DISTANCE, GUARDRAIL_EDGE, ROAD_HALF_WIDTH } from '@/game/constants';
import { biomeFor } from '@/game/biomes';
import { curveOffset } from '@/game/road';
import {
  createCheckerTexture,
  createGantryTexture,
  createSignTexture,
  type SignKind,
} from '@/utils/textures';
import { sim } from '@/utils/simBus';

const ROW_LENGTH = 2;
const ROWS = 140;
const BEHIND = 12;
const SPAN = ROWS * ROW_LENGTH;
const WRAP = 360;
const GATE_AHEAD = 26;
const EDGE = GUARDRAIL_EDGE;
const POST_GAP = 5;
const POSTS_PER_SIDE = Math.ceil(SPAN / POST_GAP);

interface RailSide {
  positions: Float32Array;
  geometry: THREE.BufferGeometry;
}

function buildRail(): RailSide {
  const positions = new Float32Array(ROWS * 2 * 3);
  const indices: number[] = [];
  for (let i = 0; i < ROWS - 1; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -SPAN / 2), SPAN);
  return { positions, geometry };
}

function wrapAhead(ahead: number, distance: number): number {
  return (((ahead - distance) % WRAP) + WRAP) % WRAP;
}

interface SignData {
  ahead: number;
  side: -1 | 1;
  kind: SignKind;
}

const SIGNS: SignData[] = [
  { ahead: 28, side: -1, kind: 'coast' },
  { ahead: 76, side: 1, kind: 'curve' },
  { ahead: 136, side: -1, kind: 'speed' },
  { ahead: 196, side: 1, kind: 'endurance' },
  { ahead: 256, side: -1, kind: 'curve' },
  { ahead: 318, side: 1, kind: 'coast' },
];

export function TrackDetails() {
  const railLeft = useMemo(buildRail, []);
  const railRight = useMemo(buildRail, []);
  const leftRef = useRef<THREE.Mesh>(null);
  const rightRef = useRef<THREE.Mesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  const gantry = useRef<THREE.Group>(null);
  const signGroup = useRef<THREE.Group>(null);
  const startLine = useRef<THREE.Mesh>(null);

  const gantryTexture = useMemo(createGantryTexture, []);
  const checkerTexture = useMemo(() => {
    const texture = createCheckerTexture();
    texture.repeat.set(5, 1);
    return texture;
  }, []);
  const signTextures = useMemo(
    () => ({
      coast: createSignTexture('coast'),
      curve: createSignTexture('curve'),
      speed: createSignTexture('speed'),
      endurance: createSignTexture('endurance'),
    }),
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const railMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#B4BEC8', side: THREE.DoubleSide, toneMapped: false }),
    []
  );
  const postGeometry = useMemo(() => new THREE.BoxGeometry(0.1, 0.64, 0.13), []);
  const postMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#8D98A3', toneMapped: false }),
    []
  );

  useFrame(() => {
    const biome = biomeFor(sim.day, sim.mode);
    const curve = sim.curve;
    const distance = sim.distance;
    const bothSides = biome.hillSide === 'both' || biome.coast;

    const updateRail = (rail: RailSide, side: number, yTop: number, yBottom: number) => {
      for (let i = 0; i < ROWS; i++) {
        const z = BEHIND - i * ROW_LENGTH;
        const ahead = Math.max(0, -z);
        const offset = curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
        const x = offset + side * EDGE;
        const o = i * 6;
        rail.positions[o] = x;
        rail.positions[o + 1] = yTop;
        rail.positions[o + 2] = z;
        rail.positions[o + 3] = x;
        rail.positions[o + 4] = yBottom;
        rail.positions[o + 5] = z;
      }
      rail.geometry.attributes.position.needsUpdate = true;
    };

    updateRail(railLeft, -1, 0.72, 0.54);
    updateRail(railRight, 1, 0.72, 0.54);
    if (leftRef.current) leftRef.current.visible = true;
    if (rightRef.current) rightRef.current.visible = bothSides;

    if (postRef.current) {
      let index = 0;
      for (const side of [-1, 1]) {
        const show = side === -1 || bothSides;
        for (let i = 0; i < POSTS_PER_SIDE; i++) {
          const ahead = i * POST_GAP;
          const offset = curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
          dummy.position.set(offset + side * EDGE, 0.36, -ahead);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(show ? 1 : 0, show ? 1 : 0, show ? 1 : 0);
          dummy.updateMatrix();
          postRef.current.setMatrixAt(index++, dummy.matrix);
        }
      }
      postRef.current.instanceMatrix.needsUpdate = true;
    }

    if (gantry.current) {
      const ahead = GATE_AHEAD - distance;
      gantry.current.position.set(curveOffset(curve, Math.max(0, ahead)), 0, -ahead);
      gantry.current.visible = ahead > -7;
    }

    if (signGroup.current) {
      for (let i = 0; i < SIGNS.length; i++) {
        const sign = SIGNS[i];
        const child = signGroup.current.children[i];
        if (!child) continue;
        const ahead = wrapAhead(sign.ahead, distance);
        const x = sign.side * (EDGE + 1.2) + curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
        child.position.set(x, 0, -ahead);
        child.visible = ahead < 330;
      }
    }

    if (startLine.current) {
      const ahead = GATE_AHEAD - distance;
      startLine.current.position.set(curveOffset(curve, Math.max(0, ahead)), 0.05, -ahead);
      startLine.current.visible = ahead > -1.5;
    }
  });

  return (
    <group name="track">
      <mesh ref={leftRef} geometry={railLeft.geometry} material={railMaterial} frustumCulled={false} />
      <mesh ref={rightRef} geometry={railRight.geometry} material={railMaterial} frustumCulled={false} />
      <instancedMesh
        ref={postRef}
        args={[postGeometry, postMaterial, POSTS_PER_SIDE * 2]}
        frustumCulled={false}
      />

      <group ref={gantry}>
        <mesh position={[-(ROAD_HALF_WIDTH + 1.2), 2.7, 0]}>
          <boxGeometry args={[0.32, 5.4, 0.32]} />
          <meshBasicMaterial color="#20262F" toneMapped={false} />
        </mesh>
        <mesh position={[ROAD_HALF_WIDTH + 1.2, 2.7, 0]}>
          <boxGeometry args={[0.32, 5.4, 0.32]} />
          <meshBasicMaterial color="#20262F" toneMapped={false} />
        </mesh>
        <mesh position={[0, 5.35, 0]}>
          <boxGeometry args={[(ROAD_HALF_WIDTH + 1.2) * 2 + 0.32, 0.42, 0.42]} />
          <meshBasicMaterial color="#20262F" toneMapped={false} />
        </mesh>
        <mesh position={[0, 4.48, 0.24]}>
          <planeGeometry args={[11.2, 1.28]} />
          <meshBasicMaterial map={gantryTexture} toneMapped={false} />
        </mesh>
      </group>

      <group ref={signGroup}>
        {SIGNS.map((sign, i) => (
          <group key={i}>
            <mesh position={[-0.95, 1.1, 0]}>
              <boxGeometry args={[0.09, 2.2, 0.09]} />
              <meshBasicMaterial color="#5C6670" toneMapped={false} />
            </mesh>
            <mesh position={[0.95, 1.1, 0]}>
              <boxGeometry args={[0.09, 2.2, 0.09]} />
              <meshBasicMaterial color="#5C6670" toneMapped={false} />
            </mesh>
            <mesh position={[0, 2.15, 0.02]}>
              <planeGeometry args={[2.9, 1.45]} />
              <meshBasicMaterial map={signTextures[sign.kind]} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      <mesh ref={startLine} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROAD_HALF_WIDTH * 2, 1.4]} />
        <meshBasicMaterial map={checkerTexture} toneMapped={false} />
      </mesh>
    </group>
  );
}
