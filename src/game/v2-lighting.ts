/**
 * Lighting configuration for Endurance 25D V2.0
 * Defines dynamic lighting behavior, intensity thresholds, and visual parameters.
 */

export interface V2LightingConfig {
  // Base intensities for different phases
  day: {
    minIntensity: number;
    maxIntensity: number;
    cutoffDistance: number;
  };
  dusk: {
    minIntensity: number;
    maxIntensity: number;
    cutoffDistance: number;
  };
  night: {
    minIntensity: number;
    maxIntensity: number;
    cutoffDistance: number;
    tailLightIntensity: number;
    headLightIntensity: number;
  };

  // Curve-based intensity adjustment
  curve: {
    sensitivity: number;
    maxTurnCurve: number;
    minTurnCurve: number;
    bias: number;
  };

  // Distance-based visibility
  distance: {
    headlightRange: number;
    tailLightRange: number;
    offroadVisibility: number;
  };

  // Animations
  animation: {
    fadeInDuration: number;
    fadeOutDuration: number;
    pulseSpeed: number;
    pulseAmplitude: number;
  };
}

/**
 * Default lighting configuration - balances player visibility with game atmosphere
 */
export const DEFAULT_V2_LIGHTING: V2LightingConfig = {
  day: {
    minIntensity: 0.2,
    maxIntensity: 0.35,
    cutoffDistance: 80,
  },
  dusk: {
    minIntensity: 0.5,
    maxIntensity: 0.75,
    cutoffDistance: 70,
  },
  night: {
    minIntensity: 1.0,
    maxIntensity: 1.4,
    cutoffDistance: 150,
    tailLightIntensity: 0.6,
    headLightIntensity: 1.2,
  },
  curve: {
    sensitivity: 0.4,
    maxTurnCurve: 0.5,
    minTurnCurve: 0.2,
    bias: 0.15,
  },
  distance: {
    headlightRange: 150,
    tailLightRange: 180,
    offroadVisibility: 120,
  },
  animation: {
    fadeInDuration: 0.3,
    fadeOutDuration: 0.4,
    pulseSpeed: 2.0,
    pulseAmplitude: 0.05,
  },
} as const;

/**
 * Calculate intensity based on phase, curve, and distance
 */
export function calculateIntensity(
  intensityBase: number,
  curve: number,
  distance: number,
  config: V2LightingConfig
): number {
  // Apply curve-based adjustment
  const curveFactor = clamp(
    curve * (config.curve.sensitivity / config.curve.maxTurnCurve),
    config.curve.minTurnCurve,
    config.curve.bias
  );

  let adjustedIntensity = intensityBase * (1 + curveFactor * 0.3);

  // Apply distance attenuation
  const maxDist = Math.max(config.distance.headlightRange, config.distance.tailLightRange);
  const distanceFactor = Math.max(0, 1 - (distance / maxDist));

  // Exponential falloff for more realistic lighting
  adjustedIntensity *= (1 - distanceFactor * 0.7);

  return clamp(adjustedIntensity, config.night.minIntensity, config.night.maxIntensity);
}

/**
 * Determine turn direction (-1 = left, 1 = right, 0 = straight)
 */
export function calculateTurnDirection(curve: number, turnSpeed: number): number {
  if (Math.abs(curve) < 0.01) return 0;

  // Lower turnSpeed means tighter sensing (more responsive)
  const sensitivity = Math.max(0.5, 3.0 - turnSpeed / 30);
  const normalizedCurve = Math.max(-1, Math.min(1, curve / config.curve.sensitivity));

  // Add slight randomness for night (parallax-like visual)
  const noise = config.night.minIntensity > 1
    ? (Math.random() - 0.5) * config.animation.pulseAmplitude * 0.5
    : 0;

  return Math.round(normalizedCurve * sensitivity) + noise;
}

/**
 * Get light range based on surface conditions
 */
export function getDistanceRange(surface: 'road' | 'offroad' | 'ice' | 'wet'): number {
  const surfaceRanges: Record<'road' | 'offroad' | 'ice' | 'wet', number> = {
    road: 150,
    offroad: 120,
    ice: 100,
    wet: 140,
  };
  return surfaceRanges[surface];
}

const config = DEFAULT_V2_LIGHTING;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
