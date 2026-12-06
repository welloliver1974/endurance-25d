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

interface FlowerData {
  ahead: number;
  side: number;
  lateral: number;
  scale: number;
  color: number;
}

const FLOWER_COLORS = ['#F2C94C', '#E86A92', '#F4F1E8', '#B98CF0', '#F08A4B'];

interface BirdData {
  ahead: number;
  side: number;
  height: number;
  lateral: number;
  phase: number;
}

const BIRDS: BirdData[] = Array.from({ length: 8 }, (_, i) => ({
  ahead: i * 42 + 13,
  side: i % 2 === 0 ? -1 : 1,
  height: 13 + (i % 4) * 4.5,
  lateral: 20 + (i % 3) * 14,
  phase: i * 1.3,
}));

interface NeonData {
  ahead: number;
  side: number;
  lateral: number;
  height: number;
  width: number;
  heightPx: number;
  color: string;
  phase: number;
}

const NEON: NeonData[] = [
  { ahead: 38, side: -1, lateral: 16, height: 12, width: 5.2, heightPx: 1.4, color: '#FF4FA3', phase: 0.3 },
  { ahead: 74, side: 1, lateral: 19, height: 17, width: 4.2, heightPx: 2.2, color: '#4FD8FF', phase: 1.7 },
  { ahead: 112, side: -1, lateral: 22, height: 9, width: 6.0, heightPx: 1.2, color: '#FFC24F', phase: 2.4 },
  { ahead: 151, side: 1, lateral: 15, height: 14, width: 3.6, heightPx: 2.0, color: '#7CFF6B', phase: 3.1 },
  { ahead: 188, side: -1, lateral: 25, height: 20, width: 5.6, heightPx: 1.6, color: '#FF6B4F', phase: 0.9 },
  { ahead: 226, side: 1, lateral: 24, height: 11, width: 4.6, heightPx: 1.3, color: '#C77CFF', phase: 2.0 },
  { ahead: 264, side: -1, lateral: 18, height: 16, width: 4.0, heightPx: 2.4, color: '#4FFFC2', phase: 1.2 },
  { ahead: 305, side: 1, lateral: 21, height: 13, width: 5.0, heightPx: 1.5, color: '#FF4FA3', phase: 2.8 },
];

const LAYER_SPECS = [
  { count: 18, lateral: [128, 196] as const, sx: [52, 92] as const, sy: [28, 50] as const, sz: [44, 82] as const, speed: 0.72 },
  { count: 22, lateral: [80, 140] as const, sx: [32, 60] as const, sy: [20, 40] as const, sz: [28, 58] as const, speed: 0.82 },
  { count: 26, lateral: [50, 88] as const, sx: [20, 36] as const, sy: [12, 26] as const, sz: [20, 42] as const, speed: 0.9 },
  { count: 32, lateral: [28, 50] as const, sx: [10, 18] as const, sy: [6, 15] as const, sz: [12, 24] as const, speed: 0.98 },
];
/** Farthest layer uses the lightest hill colour, then mid, front, front. */
const HILL_COLOR_INDEX = [0, 1, 2, 2];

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

  const flowers: FlowerData[] = [];
  for (let i = 0; i < 90; i++) {
    flowers.push({
      ahead: rand() * WRAP,
      side: i % 2 === 0 ? -1 : 1,
      lateral: 7.4 + rand() * 6.5,
      scale: 0.22 + rand() * 0.38,
      color: Math.floor(rand() * FLOWER_COLORS.length),
    });
  }

  const poles = Array.from({ length: 22 }, (_, i) => ({
    ahead: (i / 22) * WRAP + rand() * 5,
    side: -1,
  }));

  return { hillLayers, trees, bushes, rocks, buildings, flowers, poles };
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
  const flowerMesh = useRef<THREE.InstancedMesh>(null);
  const utilityPoleMesh = useRef<THREE.InstancedMesh>(null);
  const utilityArmMesh = useRef<THREE.InstancedMesh>(null);
  const birdGroup = useRef<THREE.Group>(null);
  const neonGroup = useRef<THREE.Group>(null);
  const neonMaterials = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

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
  const neonTexture = useMemo(
    () => createGlowTexture('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)'),
    []
  );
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
        color.set(biome.hills[HILL_COLOR_INDEX[layer] ?? 0]).offsetHSL(0, 0, (rand() - 0.5) * 0.07);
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
      [flowerMesh.current, data.flowers.length],
      [utilityPoleMesh.current, data.poles.length],
      [utilityArmMesh.current, data.poles.length],
    ] as const) {
      if (!mesh) continue;
      for (let i = 0; i < count; i++) {
        mesh.setMatrixAt(i, new THREE.Matrix4());
        mesh.setColorAt(i, new THREE.Color('#ffffff'));
      }
    }
    if (flowerMesh.current) {
      const color = new THREE.Color();
      for (let i = 0; i < data.flowers.length; i++) {
        flowerMesh.current.setColorAt(i, color.set(FLOWER_COLORS[data.flowers[i].color]));
      }
      if (flowerMesh.current.instanceColor) flowerMesh.current.instanceColor.needsUpdate = true;
    }
  }, [data]);

  useFrame((state) => {
    const distance = sim.distance;
    const curve = sim.curve;
    const biome = biomeFor(sim.day, sim.mode);
    const inlandOnly = biome.hillSide === 'inland';
    const time = state.clock.elapsedTime;

    if (biome.id !== lastBiome.current) {
      lastBiome.current = biome.id;
      applyBiome(biome);
    }

    for (let layer = 0; layer < data.hillLayers.length; layer++) {
      const mesh = hillMeshes.current[layer];
      if (!mesh) continue;
      const spec = LAYER_SPECS[layer];
      const factor = 0.58 + layer * 0.14;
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

    // Wildflowers along the verge.
    if (flowerMesh.current) {
      for (let i = 0; i < data.flowers.length; i++) {
        const flower = data.flowers[i];
        const ahead = wrapAhead(flower.ahead, distance);
        const hidden = inlandOnly && flower.side > 0;
        dummy.position.set(
          sideX(flower.side, flower.lateral, ahead, curve),
          0.05,
          -ahead
        );
        dummy.rotation.set(0, flower.ahead, 0);
        dummy.scale.set(
          hidden ? 0 : flower.scale,
          hidden ? 0 : flower.scale * 1.5,
          hidden ? 0 : flower.scale
        );
        dummy.updateMatrix();
        flowerMesh.current.setMatrixAt(i, dummy.matrix);
      }
      flowerMesh.current.instanceMatrix.needsUpdate = true;
    }

    // Utility poles on the inland verge.
    if (utilityPoleMesh.current) {
      for (let i = 0; i < data.poles.length; i++) {
        const pole = data.poles[i];
        const ahead = wrapAhead(pole.ahead, distance);
        const x = sideX(pole.side, 8.8, ahead, curve);
        dummy.position.set(x, 3.6, -ahead);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        utilityPoleMesh.current.setMatrixAt(i, dummy.matrix);
        if (utilityArmMesh.current) {
          dummy.position.set(x, 6.6, -ahead);
          dummy.updateMatrix();
          utilityArmMesh.current.setMatrixAt(i, dummy.matrix);
        }
      }
      utilityPoleMesh.current.instanceMatrix.needsUpdate = true;
      if (utilityArmMesh.current) utilityArmMesh.current.instanceMatrix.needsUpdate = true;
    }

    // Distant birds with flapping wings.
    if (birdGroup.current) {
      birdGroup.current.visible = !sim.city;
      for (let i = 0; i < BIRDS.length; i++) {
        const bird = BIRDS[i];
        const child = birdGroup.current.children[i] as THREE.Group | undefined;
        if (!child) continue;
        const ahead = wrapAhead(bird.ahead, distance * 0.55);
        child.position.set(
          sideX(bird.side, bird.lateral, ahead, curve, 0.5),
          bird.height + Math.sin(time * 0.6 + bird.phase) * 0.6,
          -ahead
        );
        const flap = Math.sin(time * 7 + bird.phase) * 0.6;
        const left = child.children[0] as THREE.Group | undefined;
        const right = child.children[1] as THREE.Group | undefined;
        if (left) left.rotation.z = 0.3 + flap;
        if (right) right.rotation.z = -0.3 - flap;
      }
    }

    // City neon signs: soft flicker, strongest at night.
    if (neonGroup.current) {
      neonGroup.current.visible = sim.city;
      const night = Math.max(0, Math.min(1, (sim.light - 0.55) / 0.9));
      for (let i = 0; i < NEON.length; i++) {
        const sign = NEON[i];
        const child = neonGroup.current.children[i] as THREE.Mesh | undefined;
        if (!child) continue;
        const ahead = wrapAhead(sign.ahead, distance);
        child.position.set(
          sideX(sign.side, sign.lateral, ahead, curve),
          sign.height,
          -ahead
        );
        child.visible = ahead < 320;
        const material = neonMaterials.current[i];
        if (material) {
          const flicker = 0.5 + 0.5 * Math.sin(time * 6 + sign.phase);
          const dropout = Math.sin(time * 1.7 + sign.phase * 3) > 0.94 ? 0.2 : 1;
          material.opacity = (0.35 + flicker * 0.45) * dropout * night;
        }
      }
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

        <instancedMesh
          ref={flowerMesh}
          args={[undefined, undefined, data.flowers.length]}
          frustumCulled={false}
        >
          <coneGeometry args={[1, 1, 5]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>

        <instancedMesh
          ref={utilityPoleMesh}
          args={[undefined, undefined, data.poles.length]}
          frustumCulled={false}
        >
          <cylinderGeometry args={[0.08, 0.12, 7.2, 5]} />
          <meshLambertMaterial color="#4A3B2E" flatShading />
        </instancedMesh>
        <instancedMesh
          ref={utilityArmMesh}
          args={[undefined, undefined, data.poles.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[1.7, 0.09, 0.09]} />
          <meshLambertMaterial color="#4A3B2E" flatShading />
        </instancedMesh>
      </group>

      <group ref={birdGroup}>
        {BIRDS.map((bird, i) => (
          <group key={i} position={[bird.side * bird.lateral, bird.height, -bird.ahead]}>
            <group>
              <mesh position={[-0.48, 0, 0]}>
                <planeGeometry args={[0.95, 0.16]} />
                <meshBasicMaterial color="#2A2F38" side={THREE.DoubleSide} transparent opacity={0.85} toneMapped={false} />
              </mesh>
            </group>
            <group>
              <mesh position={[0.48, 0, 0]}>
                <planeGeometry args={[0.95, 0.16]} />
                <meshBasicMaterial color="#2A2F38" side={THREE.DoubleSide} transparent opacity={0.85} toneMapped={false} />
              </mesh>
            </group>
          </group>
        ))}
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

      <group ref={neonGroup}>
        {NEON.map((sign, i) => (
          <mesh key={i} position={[sign.side * sign.lateral, sign.height, -sign.ahead]}>
            <planeGeometry args={[sign.width, sign.heightPx]} />
            <meshBasicMaterial
              ref={(node) => {
                neonMaterials.current[i] = node;
              }}
              map={neonTexture}
              color={sign.color}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        ))}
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
