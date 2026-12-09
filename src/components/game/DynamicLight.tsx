'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { fx } from '@/utils/fxBus';
import { calculateTurnDirection } from '@/game/v2-lighting';

interface DynamicLightProps {
  position: [number, number, number];
  intensity: number;
  color: THREE.Color;
  curve: number;
  turnDirection: number;
  surface: 'road' | 'offroad' | 'ice' | 'wet';
  animationScale: number;
  showSpotlight: boolean;
}

/**
 * Dynamic light component with procedural spotlight effect
 */
export function DynamicLight({
  position,
  intensity,
  color,
  curve,
  turnDirection,
  surface,
  animationScale,
  showSpotlight = true,
}: DynamicLightProps) {
  const lightRef = useRef<THREE.SpotLight>(null);
  const targetRef = useRef<THREE.Object3D>(null);

  // Calculate spotlight cone based on turn direction and curve
  const turnAngle = Math.atan(curve * 0.3) * 30;
  const turnOffset = Math.sign(turnDirection) * (Math.abs(turnDirection) * 5);

  // Create animated pulse for authenticity
  const pulseIntensity = 1 + Math.sin(Date.now() * 0.002 * animationScale) * 0.1;

  const adjustedIntensity = intensity * pulseIntensity * (1 + curve * 0.2);

  // If spotlight is not enabled, render just a point light
  if (!showSpotlight) {
    return (
      <pointLight
        position={position}
        intensity={intensity}
        color={color}
        distance={150}
        decay={2}
      />
    );
  }

  return (
    <>
      {/* Target for spotlight cone center */}
      <object3D ref={targetRef} position={[turnOffset, 0, -40]}>
        <spotLight
          ref={lightRef}
          position={position}
          target={targetRef}
          angle={Math.PI / 6} // 30 degree cone
          penumbra={0.4}
          intensity={adjustedIntensity}
          color={color}
          distance={150}
          decay={2}
          castShadow
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
          shadow-bias={-0.0001}
          shadow-normalBias={0.05}
          transparent
          opacity={0.9}
        />
      </object3D>

      {/* Add ambient glow effect */}
      <pointLight
        position={[position[0], position[1] + 0.5, position[2]]}
        intensity={adjustedIntensity * 0.3}
        color={color}
        distance={50}
      />
    </>
  );
}
