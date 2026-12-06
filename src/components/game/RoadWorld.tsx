'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { engine } from '@/game/engine';
import { DRAW_DISTANCE, ROAD_HALF_WIDTH } from '@/game/constants';
import { biomeFor } from '@/game/biomes';
import { paletteFor } from '@/game/palette';
import { curveOffset } from '@/game/road';
import { createAsphaltTexture, createGroundTexture, createSoftRadial, createSunPathTexture } from '@/utils/textures';
import { sim } from '@/utils/simBus';

const ROW_LENGTH = 2;
const ROWS = 140;
const BEHIND = 12;
const SPAN = ROWS * ROW_LENGTH;
const DASH_GAP = 7;
/** Wheel tracks inside each lane (lane centres at -2.7 / 0 / 2.7). */
const WEAR_OFFSETS = [-3.32, -2.08, -0.62, 0.62, 2.08, 3.32] as const;
const WEAR_HALF = 0.17;

function buildWearGeometry(): {
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
} {
  const strips = WEAR_OFFSETS.length;
  const positions = new Float32Array(ROWS * strips * 2 * 3);
  const uvs = new Float32Array(ROWS * strips * 2 * 2);
  const indices: number[] = [];
  for (let i = 0; i < ROWS - 1; i++) {
    for (let s = 0; s < strips; s++) {
      const a = (i * strips + s) * 2;
      const b = ((i + 1) * strips + s) * 2;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  for (let i = 0; i < ROWS; i++) {
    for (let s = 0; s < strips; s++) {
      const o = (i * strips + s) * 4;
      uvs[o] = 0;
      uvs[o + 1] = (i * ROW_LENGTH) / 8;
      uvs[o + 2] = 1;
      uvs[o + 3] = (i * ROW_LENGTH) / 8;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -SPAN / 2), SPAN);
  return { geometry, positions };
}

function buildQuadGeometry(color: boolean): {
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
  colors: Float32Array | null;
} {
  const positions = new Float32Array(ROWS * 2 * 3);
  const colors = color ? new Float32Array(ROWS * 2 * 3) : null;
  const uvs = new Float32Array(ROWS * 2 * 2);
  const indices: number[] = [];
  for (let i = 0; i < ROWS - 1; i++) {
    const a = i * 2;
    // Counter-clockwise from above so the ribbon faces the camera.
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  for (let i = 0; i < ROWS; i++) {
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = (i * ROW_LENGTH) / 8;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = (i * ROW_LENGTH) / 8;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -SPAN / 2), SPAN);
  return { geometry, positions, colors };
}

const YELLOW = new THREE.Color('#FFC21A');
const BLACK = new THREE.Color('#191919');
const WHITE = new THREE.Color('#F4F7FA');

/**
 * Road as a 140-row ribbon: the centre follows the engine curve, the striped
 * shoulders keep the yellow/black language of the original, and the lane
 * dashes scroll at exactly the travelled distance.
 */
export function RoadWorld() {
  const surface = useMemo(() => buildQuadGeometry(false), []);
  const leftShoulder = useMemo(() => {
    const built = buildQuadGeometry(true);
    return { ...built, inner: -ROAD_HALF_WIDTH - 1.05, outer: -ROAD_HALF_WIDTH, y: 0.018 };
  }, []);
  const rightShoulder = useMemo(() => {
    const built = buildQuadGeometry(true);
    return { ...built, inner: ROAD_HALF_WIDTH, outer: ROAD_HALF_WIDTH + 1.05, y: 0.018 };
  }, []);
  const leftLine = useMemo(() => {
    const built = buildQuadGeometry(false);
    return { ...built, inner: -ROAD_HALF_WIDTH + 0.12, outer: -ROAD_HALF_WIDTH + 0.26, y: 0.028 };
  }, []);
  const rightLine = useMemo(() => {
    const built = buildQuadGeometry(false);
    return { ...built, inner: ROAD_HALF_WIDTH - 0.26, outer: ROAD_HALF_WIDTH - 0.12, y: 0.028 };
  }, []);
  const wear = useMemo(buildWearGeometry, []);
  const sheen = useMemo(() => buildQuadGeometry(false), []);

  const ground = useRef<THREE.Mesh>(null);
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const roadMat = useRef<THREE.MeshBasicMaterial>(null);
  const grassMat = useRef<THREE.MeshLambertMaterial>(null);
  const sheenMat = useRef<THREE.MeshBasicMaterial>(null);

  const asphalt = useMemo(() => {
    const texture = createAsphaltTexture();
    texture.repeat.set(2, 1);
    return texture;
  }, []);
  const groundTexture = useMemo(() => {
    const texture = createGroundTexture();
    texture.repeat.set(190, 190);
    return texture;
  }, []);
  const sheenTexture = useMemo(() => {
    const texture = createSunPathTexture();
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }, []);

  const lineMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#F4F7FA', toneMapped: false }),
    []
  );
  const dashGeometry = useMemo(() => new THREE.BoxGeometry(0.13, 0.02, 2.7), []);
  const dashMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#F4F7FA', toneMapped: false }),
    []
  );
  const dashCount = 2 * Math.ceil(SPAN / DASH_GAP);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempYellow = useMemo(() => new THREE.Color(), []);
  const tempBlack = useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    const biome = biomeFor(sim.day, sim.mode);
    const palette = paletteFor(sim.light, biome);
    const light = sim.light;
    const curve = sim.curve;
    const distance = sim.distance;
    const time = state.clock.elapsedTime;

    roadMat.current?.color.set(palette.road);
    asphalt.offset.y = (distance / 8) % 1;
    if (grassMat.current) {
      grassMat.current.color.set(
        sim.city ? (light > 1.5 ? '#0C1018' : '#231F26') : palette.grass
      );
    }
    lineMaterial.color.copy(WHITE).multiplyScalar(1 - Math.min(1.8, light) * 0.24);
    dashMaterial.color.copy(lineMaterial.color);

    tempYellow.copy(YELLOW).multiplyScalar(1 - Math.min(1.8, light) * 0.2);
    tempBlack.copy(BLACK).multiplyScalar(1 - Math.min(1.8, light) * 0.2);

    for (let i = 0; i < ROWS; i++) {
      const z = BEHIND - i * ROW_LENGTH;
      const ahead = Math.max(0, -z);
      const offset = curveOffset(curve, Math.min(DRAW_DISTANCE, ahead));
      const o = i * 6;

      surface.positions[o] = offset - ROAD_HALF_WIDTH;
      surface.positions[o + 1] = 0;
      surface.positions[o + 2] = z;
      surface.positions[o + 3] = offset + ROAD_HALF_WIDTH;
      surface.positions[o + 4] = 0;
      surface.positions[o + 5] = z;

      const stripe = Math.floor((distance + ahead) / 3.6) % 2 === 0;
      const active = stripe ? tempYellow : tempBlack;

      for (const ribbon of [leftShoulder, rightShoulder]) {
        ribbon.positions[o] = offset + ribbon.inner;
        ribbon.positions[o + 1] = ribbon.y;
        ribbon.positions[o + 2] = z;
        ribbon.positions[o + 3] = offset + ribbon.outer;
        ribbon.positions[o + 4] = ribbon.y;
        ribbon.positions[o + 5] = z;
        if (ribbon.colors) {
          ribbon.colors[o] = active.r;
          ribbon.colors[o + 1] = active.g;
          ribbon.colors[o + 2] = active.b;
          ribbon.colors[o + 3] = active.r;
          ribbon.colors[o + 4] = active.g;
          ribbon.colors[o + 5] = active.b;
        }
      }

      for (const ribbon of [leftLine, rightLine]) {
        ribbon.positions[o] = offset + ribbon.inner;
        ribbon.positions[o + 1] = ribbon.y;
        ribbon.positions[o + 2] = z;
        ribbon.positions[o + 3] = offset + ribbon.outer;
        ribbon.positions[o + 4] = ribbon.y;
        ribbon.positions[o + 5] = z;
      }

      // Wheel wear inside each lane.
      for (let s = 0; s < WEAR_OFFSETS.length; s++) {
        const x = offset + WEAR_OFFSETS[s];
        const wo = (i * WEAR_OFFSETS.length + s) * 6;
        wear.positions[wo] = x - WEAR_HALF;
        wear.positions[wo + 1] = 0.012;
        wear.positions[wo + 2] = z;
        wear.positions[wo + 3] = x + WEAR_HALF;
        wear.positions[wo + 4] = 0.012;
        wear.positions[wo + 5] = z;
      }

      // Wet sheen sits just above the asphalt and fades in at dusk/night.
      sheen.positions[o] = offset - ROAD_HALF_WIDTH;
      sheen.positions[o + 1] = 0.006;
      sheen.positions[o + 2] = z;
      sheen.positions[o + 3] = offset + ROAD_HALF_WIDTH;
      sheen.positions[o + 4] = 0.006;
      sheen.positions[o + 5] = z;
    }

    for (const ribbon of [leftShoulder, rightShoulder]) {
      ribbon.geometry.attributes.position.needsUpdate = true;
      const attr = ribbon.geometry.getAttribute('color') as THREE.BufferAttribute;
      attr.needsUpdate = true;
    }
    for (const ribbon of [leftLine, rightLine]) {
      ribbon.geometry.attributes.position.needsUpdate = true;
    }
    surface.geometry.attributes.position.needsUpdate = true;
    wear.geometry.attributes.position.needsUpdate = true;
    sheen.geometry.attributes.position.needsUpdate = true;

    if (sheenMat.current) {
      const wet = Math.max(0, Math.min(1, (light - 0.7) / 0.9));
      sheenMat.current.opacity = wet * 0.1;
      sheenTexture.offset.y = (distance / 46 + time * 0.01) % 1;
    }

    if (dashRef.current) {
      let index = 0;
      const perLane = dashCount / 2;
      for (let lane = 0; lane < 2; lane++) {
        const laneOffset = lane === 0 ? -1.3 : 1.3;
        for (let i = 0; i < perLane; i++) {
          const ahead = (((i * DASH_GAP - distance) % SPAN) + SPAN) % SPAN;
          dummy.position.set(
            curveOffset(curve, Math.min(DRAW_DISTANCE, ahead)) + laneOffset,
            0.035,
            -ahead
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          dashRef.current.setMatrixAt(index++, dummy.matrix);
        }
      }
      dashRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="road">
      <mesh ref={ground} position={[0, -0.09, -SPAN / 2 + 20]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1500, 1500, 1, 1]} />
        <meshLambertMaterial ref={grassMat} map={groundTexture} color="#3E9B4F" />
      </mesh>

      <mesh geometry={surface.geometry} frustumCulled={false}>
        <meshBasicMaterial
          ref={roadMat}
          map={asphalt}
          color="#5A6068"
          toneMapped={false}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      <mesh geometry={leftShoulder.geometry} frustumCulled={false}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={rightShoulder.geometry} frustumCulled={false}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>

      <mesh geometry={leftLine.geometry} material={lineMaterial} frustumCulled={false} />
      <mesh geometry={rightLine.geometry} material={lineMaterial} frustumCulled={false} />

      <mesh geometry={wear.geometry} frustumCulled={false}>
        <meshBasicMaterial
          color="#14181E"
          transparent
          opacity={0.16}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh geometry={sheen.geometry} frustumCulled={false}>
        <meshBasicMaterial
          ref={sheenMat}
          map={sheenTexture}
          color="#A8C8E8"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <instancedMesh
        ref={dashRef}
        args={[dashGeometry, dashMaterial, dashCount]}
        frustumCulled={false}
      />
      <IcePatches />
    </group>
  );
}

function IcePatches() {
  const texture = useMemo(() => createSoftRadial('rgba(226,248,255,0.95)'), []);
  const meshes = useRef<Array<THREE.Mesh | null>>([]);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        toneMapped: false,
      }),
    [texture]
  );

  useFrame(() => {
    for (let i = 0; i < engine.ice.length; i++) {
      const mesh = meshes.current[i];
      const patch = engine.ice[i];
      if (!mesh) continue;
      mesh.visible =
        patch.active && patch.distanceAhead > -20 && patch.distanceAhead < DRAW_DISTANCE;
      const ahead = Math.max(0, patch.distanceAhead);
      mesh.position.set(
        patch.x + curveOffset(sim.curve, Math.min(DRAW_DISTANCE, ahead)),
        0.05,
        -patch.distanceAhead
      );
    }
    material.opacity = 0.28 + Math.sin(performance.now() / 900) * 0.05;
  });

  return (
    <group>
      {Array.from({ length: 4 }, (_, i) => (
        <mesh
          key={i}
          ref={(node) => {
            meshes.current[i] = node;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          material={material}
        >
          <planeGeometry args={[3.4, 14]} />
        </mesh>
      ))}
    </group>
  );
}
