'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DRAW_DISTANCE } from '@/game/constants';
import { biomeFor, type Biome } from '@/game/biomes';
import { mulberry32 } from '@/game/random';
import { curveOffset } from '@/game/road';
import { createGlowTexture } from '@/utils/textures';
import { sim } from '@/utils/simBus';

const WRAP = 340;

interface HillData {
  ahead: number;
  side: number;
  lateral: number;
  sx: number;
  sy: number;
  sz: number;
  rot: number;
}

interface TreeData {
  ahead: number;
  side: number;
  lateral: number;
  height: number;
  radius: number;
  rot: number;
}

interface RockData {
  ahead: number;
  side: number;
  lateral: number;
  scale: number;
  rot: number;
}

interface BushData {
  ahead: number;
  side: number;
  lateral: number;
  scale: number;
  rot: number;
}

interface BuildingData {
  ahead: number;
  side: number;
  lateral: number;
  width: number;
  height: number;
  depth: number;
  rot: number;
}

const LAYER_SPECS = [
  { count: 22, lateral: [80, 140] as const, sx: [32, 60] as const, sy: [20, 40] as const, sz: [28, 58] as const, speed: 0.82 },
  { count: 26, lateral: [50, 88] as const, sx: [20, 36] as const, sy: [12, 26] as const, sz: [20, 42] as const, speed: 0.9 },
  { count: 32, lateral: [28, 50] as const, sx: [10, 18] as const, sy: [6, 15] as const, sz: [12, 24] as const, speed: 0.98 },
];

function makeData() {
  const rand = mulberry32(0xc0ffee);

  const hillLayers: HillData[][] = LAYER_SPECS.map((spec) =>
    Array.from({ length: spec.count }, (_, i) => ({
      ahead: (i / spec.count) * WRAP + rand() * 12,
      side: i % 2 === 0 ? -1 : 1,
      lateral: spec.lateral[0] + rand() * (spec.lateral[1] - spec.lateral[0]),
      sx: spec.sx[0] + rand() * (spec.sx[1] - spec.sx[0]),
      sy: spec.sy[0] + rand() * (spec.sy[1] - spec.sy[0]),
      sz: spec.sz[0] + rand() * (spec.sz[1] - spec.sz[0]),
      rot: rand() * Math.PI,
    }))
  );

  const trees: TreeData[] = [];
  for (let i = 0; i < 82; i++) {
    trees.push({
      ahead: rand() * WRAP,
      side: i % 2 === 0 ? -1 : 1,
      lateral: 9.5 + rand() * 21,
      height: 3.6 + rand() * 5.8,
      radius: 0.85 + rand() * 0.95,
      rot: rand() * Math.PI,
    });
  }

  const bushes: BushData[] = [];
  for (let i = 0; i < 58; i++) {
    bushes.push({
      ahead: rand() * WRAP,
      side: i % 3 === 0 ? 1 : -1,
      lateral: 8.2 + rand() * 15,
      scale: 0.5 + rand() * 1.1,
      rot: rand() * Math.PI,
    });
  }

  const rocks: RockData[] = [];
  for (let i = 0; i < 28; i++) {
    rocks.push({
      ahead: rand() * WRAP,
      side: i % 2 === 0 ? -1 : 1,
      lateral: 8.4 + rand() * 13,
      scale: 0.5 + rand() * 1.5,
      rot: rand() * Math.PI,
    });
  }

  const buildings: BuildingData[] = [];
  for (let i = 0; i < 36; i++) {
    buildings.push({
      ahead: (i / 36) * WRAP + rand() * 6,
      side: i % 2 === 0 ? -1 : 1,
      lateral: 13 + rand() * 30,
      width: 6 + rand() * 9,
      height: 11 + rand() * 32,
      depth: 8 + rand() * 14,
      rot: (rand() - 0.5) * 0.22,
    });
  }

  return { hillLayers, trees, bushes, rocks, buildings };
}

function wrapAhead(ahead: number, distance: number): number {
  return (((ahead - distance) % WRAP) + WRAP) % WRAP;
}

function sideX(side: number, lateral: number, ahead: number, curve: number, factor = 1): number {
  return side * lateral + curveOffset(curve, Math.min(DRAW_DISTANCE, ahead)) * factor;
}

export function Scenery() {
  const data = useMemo(makeData, []);
  const hillMeshes = useRef<Array<THREE.InstancedMesh | null>>([]);
  const treeMesh = useRef<THREE.InstancedMesh>(null);
  const treeTopMesh = useRef<THREE.InstancedMesh>(null);
  const trunkMesh = useRef<THREE.InstancedMesh>(null);
  const bushMesh = useRef<THREE.InstancedMesh>(null);
  const rockMesh = useRef<THREE.InstancedMesh>(null);
  const buildingMesh = useRef<THREE.InstancedMesh>(null);
  const treesGroup = useRef<THREE.Group>(null);
  const cityGroup = useRef<THREE.Group>(null);
  const lampGroup = useRef<THREE.Group>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lastBiome = useRef<string>('');

  const buildingTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#141C2C';
      ctx.fillRect(0, 0, 128, 256);
      const rand = mulberry32(77);
      for (let fy = 8; fy < 248; fy += 22) {
        ctx.fillStyle = 'rgba(6,10,18,0.8)';
        ctx.fillRect(0, fy + 15, 128, 5);
        for (let fx = 8; fx < 120; fx += 20) {
          if (rand() < 0.55) {
            const warm = rand();
            ctx.fillStyle =
              warm < 0.6
                ? 'rgba(255,196,107,0.95)'
                : warm < 0.85
                  ? 'rgba(255,225,178,0.9)'
                  : 'rgba(157,214,255,0.85)';
            ctx.fillRect(fx, fy, 11, 12);
          } else {
            ctx.fillStyle = 'rgba(32,44,64,0.9)';
            ctx.fillRect(fx, fy, 11, 12);
          }
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    return texture;
  }, []);

  const lampTexture = useMemo(() => createGlowTexture('rgba(255,206,128,1)', 'rgba(255,160,60,0)'), []);
  const lampMaterial = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: lampTexture,
        color: '#FFC46B',
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [lampTexture]
  );
  const poleMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#2A3140', toneMapped: false }),
    []
  );
  const poleGeometry = useMemo(() => new THREE.CylinderGeometry(0.07, 0.09, 3.6, 5), []);
  const poleMesh = useRef<THREE.InstancedMesh>(null);
  const lampData = useMemo(() => {
    const rand = mulberry32(991);
    return Array.from({ length: 16 }, (_, i) => ({
      ahead: (i / 16) * WRAP + rand() * 4,
      side: i % 2 === 0 ? -1 : 1,
    }));
  }, []);
  const lamps = useRef<Array<THREE.Sprite | null>>([]);

  const applyBiome = (biome: Biome) => {
    const color = new THREE.Color();

    for (let layer = 0; layer < data.hillLayers.length; layer++) {
      const mesh = hillMeshes.current[layer];
      if (!mesh) continue;
      const rand = mulberry32(100 + layer);
      for (let i = 0; i < data.hillLayers[layer].length; i++) {
        color.set(biome.hills[layer]).offsetHSL(0, 0, (rand() - 0.5) * 0.07);
        mesh.setColorAt(i, color);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    if (treeMesh.current) {
      const rand = mulberry32(31337);
      for (let i = 0; i < data.trees.length; i++) {
        const base = biome.trees[Math.floor(rand() * biome.trees.length)];
        treeMesh.current.setColorAt(i, color.set(base));
        if (treeTopMesh.current) {
          treeTopMesh.current.setColorAt(i, color.set(base).offsetHSL(0, 0, 0.07));
        }
        if (trunkMesh.current) {
          trunkMesh.current.setColorAt(i, color.set(i % 2 ? '#5A4030' : '#4A3326'));
        }
      }
      if (treeMesh.current.instanceColor) treeMesh.current.instanceColor.needsUpdate = true;
      if (treeTopMesh.current?.instanceColor) treeTopMesh.current.instanceColor.needsUpdate = true;
      if (trunkMesh.current?.instanceColor) trunkMesh.current.instanceColor.needsUpdate = true;
    }

    if (bushMesh.current) {
      const rand = mulberry32(4242);
      for (let i = 0; i < data.bushes.length; i++) {
        const base = biome.trees[Math.floor(rand() * biome.trees.length)];
        bushMesh.current.setColorAt(i, color.set(base).offsetHSL(0, 0, -0.03));
      }
      if (bushMesh.current.instanceColor) bushMesh.current.instanceColor.needsUpdate = true;
    }

    if (rockMesh.current) {
      const rand = mulberry32(5151);
      for (let i = 0; i < data.rocks.length; i++) {
        rockMesh.current.setColorAt(i, color.set(biome.rocks).offsetHSL(0, 0, (rand() - 0.5) * 0.08));
      }
      if (rockMesh.current.instanceColor) rockMesh.current.instanceColor.needsUpdate = true;
    }

    if (buildingMesh.current) {
      const color2 = new THREE.Color();
      for (let i = 0; i < data.buildings.length; i++) {
        buildingMesh.current.setColorAt(i, color2.set(i % 2 ? '#C8D4E8' : '#A9B8D0'));
      }
      if (buildingMesh.current.instanceColor) buildingMesh.current.instanceColor.needsUpdate = true;
    }
  };

  useEffect(() => {
    // Matrices start at identity so instance meshes exist before the first frame.
    for (let layer = 0; layer < data.hillLayers.length; layer++) {
      const mesh = hillMeshes.current[layer];
      if (!mesh) continue;
      for (let i = 0; i < data.hillLayers[layer].length; i++) {
        mesh.setMatrixAt(i, new THREE.Matrix4());
        mesh.setColorAt(i, new THREE.Color('#ffffff'));
      }
    }
    for (const [mesh, count] of [
      [treeMesh.current, data.trees.length],
      [treeTopMesh.current, data.trees.length],
      [trunkMesh.current, data.trees.length],
      [bushMesh.current, data.bushes.length],
      [rockMesh.current, data.rocks.length],
      [buildingMesh.current, data.buildings.length],
    ] as const) {
      if (!mesh) continue;
      for (let i = 0; i < count; i++) {
        mesh.setMatrixAt(i, new THREE.Matrix4());
        mesh.setColorAt(i, new THREE.Color('#ffffff'));
      }
    }
  }, [data]);

  useFrame(() => {
    const distance = sim.distance;
    const curve = sim.curve;
    const biome = biomeFor(sim.day, sim.mode);
    const inlandOnly = biome.hillSide === 'inland';

    if (biome.id !== lastBiome.current) {
      lastBiome.current = biome.id;
      applyBiome(biome);
    }

    for (let layer = 0; layer < data.hillLayers.length; layer++) {
      const mesh = hillMeshes.current[layer];
      if (!mesh) continue;
      const spec = LAYER_SPECS[layer];
      const factor = 0.62 + layer * 0.16;
      for (let i = 0; i < data.hillLayers[layer].length; i++) {
        const hill = data.hillLayers[layer][i];
        const ahead = wrapAhead(hill.ahead, distance * spec.speed);
        const hidden = inlandOnly && hill.side > 0;
        dummy.position.set(
          sideX(hill.side, hill.lateral, ahead, curve, factor),
          -hill.sy * 0.42,
          -ahead
        );
        dummy.rotation.set(0, hill.rot, 0);
        dummy.scale.set(hidden ? 0 : hill.sx, hidden ? 0 : hill.sy, hidden ? 0 : hill.sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    if (treeMesh.current) {
      const trunkHeight = 0.45;
      for (let i = 0; i < data.trees.length; i++) {
        const tree = data.trees[i];
        const ahead = wrapAhead(tree.ahead, distance);
        const hidden = inlandOnly && tree.side > 0;
        const x = sideX(tree.side, tree.lateral, ahead, curve);
        const s = hidden ? 0 : 1;

        if (trunkMesh.current) {
          dummy.position.set(x, trunkHeight / 2, -ahead);
          dummy.rotation.set(0, tree.rot, 0);
          dummy.scale.set(0.14 * s, trunkHeight * s, 0.14 * s);
          dummy.updateMatrix();
          trunkMesh.current.setMatrixAt(i, dummy.matrix);
        }

        const lower = tree.height * 0.58;
        dummy.position.set(x, 0.35 + lower / 2, -ahead);
        dummy.rotation.set(0, tree.rot, 0);
        dummy.scale.set(tree.radius * s, lower * s, tree.radius * s);
        dummy.updateMatrix();
        treeMesh.current.setMatrixAt(i, dummy.matrix);

        if (treeTopMesh.current) {
          const upper = tree.height * 0.5;
          dummy.position.set(x, 0.55 * tree.height + 0.35, -ahead);
          dummy.rotation.set(0, tree.rot + 0.6, 0);
          dummy.scale.set(tree.radius * 0.66 * s, upper * s, tree.radius * 0.66 * s);
          dummy.updateMatrix();
          treeTopMesh.current.setMatrixAt(i, dummy.matrix);
        }
      }
      treeMesh.current.instanceMatrix.needsUpdate = true;
      if (treeTopMesh.current) treeTopMesh.current.instanceMatrix.needsUpdate = true;
      if (trunkMesh.current) trunkMesh.current.instanceMatrix.needsUpdate = true;
    }

    if (bushMesh.current) {
      for (let i = 0; i < data.bushes.length; i++) {
        const bush = data.bushes[i];
        const ahead = wrapAhead(bush.ahead, distance);
        const hidden = inlandOnly && bush.side > 0;
        const s = hidden ? 0 : bush.scale;
        dummy.position.set(
          sideX(bush.side, bush.lateral, ahead, curve),
          0.18 + bush.scale * 0.35,
          -ahead
        );
        dummy.rotation.set(0, bush.rot, 0);
        dummy.scale.set(s, s * 0.7, s);
        dummy.updateMatrix();
        bushMesh.current.setMatrixAt(i, dummy.matrix);
      }
      bushMesh.current.instanceMatrix.needsUpdate = true;
    }

    if (rockMesh.current) {
      for (let i = 0; i < data.rocks.length; i++) {
        const rock = data.rocks[i];
        const ahead = wrapAhead(rock.ahead, distance);
        const hidden = inlandOnly && rock.side > 0;
        const s = hidden ? 0 : rock.scale;
        dummy.position.set(
          sideX(rock.side, rock.lateral, ahead, curve),
          rock.scale * 0.3,
          -ahead
        );
        dummy.rotation.set(0, rock.rot, 0);
        dummy.scale.set(s, s * 0.7, s);
        dummy.updateMatrix();
        rockMesh.current.setMatrixAt(i, dummy.matrix);
      }
      rockMesh.current.instanceMatrix.needsUpdate = true;
    }

    if (buildingMesh.current) {
      for (let i = 0; i < data.buildings.length; i++) {
        const building = data.buildings[i];
        const ahead = wrapAhead(building.ahead, distance);
        dummy.position.set(
          sideX(building.side, building.lateral, ahead, curve),
          building.height / 2,
          -ahead
        );
        dummy.rotation.set(0, building.rot, 0);
        dummy.scale.set(building.width, building.height, building.depth);
        dummy.updateMatrix();
        buildingMesh.current.setMatrixAt(i, dummy.matrix);
      }
      buildingMesh.current.instanceMatrix.needsUpdate = true;
    }

    if (treesGroup.current) treesGroup.current.visible = !sim.city;
    if (cityGroup.current) cityGroup.current.visible = sim.city;
    if (lampGroup.current) {
      lampGroup.current.visible = sim.city;
      lampMaterial.opacity = 0.35 + Math.max(0, sim.light - 0.8) * 0.3;
      for (let i = 0; i < lamps.current.length; i++) {
        const lamp = lamps.current[i];
        const item = lampData[i];
        if (!lamp) continue;
        const ahead = wrapAhead(item.ahead, distance);
        const x = sideX(item.side, 6.9, ahead, curve);
        lamp.position.set(x, 3.6, -ahead);
        if (poleMesh.current) {
          dummy.position.set(x, 1.8, -ahead);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          poleMesh.current.setMatrixAt(i, dummy.matrix);
        }
      }
      if (poleMesh.current) poleMesh.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="scenery">
      {data.hillLayers.map((layer, layerIndex) => (
        <instancedMesh
          key={layerIndex}
          ref={(node) => {
            hillMeshes.current[layerIndex] = node;
          }}
          args={[undefined, undefined, layer.length]}
          frustumCulled={false}
        >
          <dodecahedronGeometry args={[1, 1]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>
      ))}

      <group ref={treesGroup}>
        <instancedMesh
          ref={treeMesh}
          args={[undefined, undefined, data.trees.length]}
          frustumCulled={false}
        >
          <coneGeometry args={[1, 1, 8]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>
        <instancedMesh
          ref={treeTopMesh}
          args={[undefined, undefined, data.trees.length]}
          frustumCulled={false}
        >
          <coneGeometry args={[1, 1, 8]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>
        <instancedMesh
          ref={trunkMesh}
          args={[undefined, undefined, data.trees.length]}
          frustumCulled={false}
        >
          <cylinderGeometry args={[1, 1.15, 1, 5]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>
        <instancedMesh
          ref={bushMesh}
          args={[undefined, undefined, data.bushes.length]}
          frustumCulled={false}
        >
          <icosahedronGeometry args={[1, 0]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>
        <instancedMesh
          ref={rockMesh}
          args={[undefined, undefined, data.rocks.length]}
          frustumCulled={false}
        >
          <icosahedronGeometry args={[1, 0]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>
      </group>

      <group ref={cityGroup}>
        <instancedMesh
          ref={buildingMesh}
          args={[undefined, undefined, data.buildings.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial map={buildingTexture} fog toneMapped={false} />
        </instancedMesh>
      </group>

      <group ref={lampGroup}>
        <instancedMesh
          ref={poleMesh}
          args={[poleGeometry, poleMaterial, lampData.length]}
          frustumCulled={false}
        />
        {lampData.map((_, i) => (
          <sprite
            key={i}
            ref={(node) => {
              lamps.current[i] = node;
            }}
            material={lampMaterial}
            scale={[2.2, 2.2, 1]}
          />
        ))}
      </group>
    </group>
  );
}
