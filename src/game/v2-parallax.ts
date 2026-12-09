/**
 * Parallax system for speed enhancement
 * Virtual layers move faster at high speeds for dramatic effect
 */

export interface ParallaxLayerConfig {
  name: string;
  minDistance: number;
  maxDistance: number;
  speedMultiplier: number;  // Base speed multiplier
  density: number;           // Objects per 100m
  type: 'terrain' | 'vegetation' | 'city' | 'rain';
  enabled: boolean;
}

export const PARALLAX_LAYERS: ParallaxLayerConfig[] = [
  {
    name: 'terrain_line',
    minDistance: -200,
    maxDistance: -100,
    speedMultiplier: 0.3,
    density: 5,
    type: 'terrain',
    enabled: true,
  },
  {
    name: 'vegetation_near',
    minDistance: -300,
    maxDistance: -150,
    speedMultiplier: 0.5,
    density: 8,
    type: 'vegetation',
    enabled: true,
  },
  {
    name: 'city_buildings',
    minDistance: -400,
    maxDistance: -200,
    speedMultiplier: 0.7,
    density: 4,
    type: 'city',
    enabled: true,
  },
  {
    name: 'rain_wind',
    minDistance: -500,
    maxDistance: -250,
    speedMultiplier: 1.0,
    density: 0, // Rain rendered separately
    type: 'rain',
    enabled: false, // Disabled by default, enabled on snowy/rainy days
  },
];

/**
 * Calculate parallax multiplier based on speed
 */
export function getSpeedMultiplier(speedKmh: number, threshold: number = 180): number {
  if (speedKmh < threshold) {
    return 1.0;
  }

  const speedRatio = (speedKmh - threshold) / (255 - threshold);
  return 1.0 + speedRatio * 0.5; // Up to 1.5x faster at max speed
}

/**
 * Calculate layer progress for parallax rendering
 */
export function getLayerProgress(
  layer: ParallaxLayerConfig,
  cameraZ: number,
  exposure: number
): number {
  const speedMult = getSpeedMultiplier(exposure);
  const baseSpeed = layer.speedMultiplier * speedMult;
  const time = Date.now() * 0.001;
  const noise = (Math.random() - 0.5) * 0.1 * speedMult;

  return baseSpeed + noise;
}

/**
 * Get appropriate parallax type for current day/weather
 */
export function getActiveParallaxType(day: number, weather: string): 'terrain' | 'vegetation' | 'city' | 'rain' | null {
  // Day 4 (Neon City) - include city lights in parallax
  if (day === 4) {
    return weather === 'clear' ? 'city' : 'vegetation';
  }

  // Day 3&5 (Snow/Ice) - additional rain/wind layer
  if (weather === 'snow') {
    return 'rain';
  }

  return null;
}
