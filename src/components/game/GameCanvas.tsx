'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { useGameStore } from '@/store/gameStore';
import { Scene } from './Scene';

export default function GameCanvas() {
  const quality = useGameStore((s) => s.settings.graphicsQuality);

  return (
    <Canvas
      flat
      dpr={quality === 'low' ? 1 : [1, 1.75]}
      gl={{ antialias: quality !== 'low', alpha: false, powerPreference: 'high-performance' }}
      camera={{ position: [0, 2.4, 5.8], fov: 62, near: 0.1, far: 460 }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  );
}
