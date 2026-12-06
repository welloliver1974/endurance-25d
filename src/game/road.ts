import { CURVE_STRENGTH, DRAW_DISTANCE } from './constants';

/** Lateral offset of the road centre at a given distance ahead of the player. */
export function curveOffset(curve: number, distanceAhead: number): number {
  const clamped = Math.max(0, Math.min(DRAW_DISTANCE, distanceAhead));
  const t = clamped / DRAW_DISTANCE;
  return curve * t * t * CURVE_STRENGTH;
}

/** Normalised curvature sample used by the renderer for the far skyline. */
export function curveAt(curve: number, distanceAhead: number): number {
  return curveOffset(curve, distanceAhead);
}
