/** Full steering lock, in CSS pixels, measured from where the thumb landed. */
export const STICK_TRAVEL = 36;
/** Ignore tiny thumb movements so the car does not twitch. */
export const STICK_DEADZONE = 0.1;

export interface StickDisplacement {
  /** Knob offset in CSS pixels, clamped to the stick travel. */
  knobX: number;
  /** Steering in [-1, 1], exactly zero inside the dead zone. */
  steer: number;
}

/**
 * Converts a horizontal thumb drag into steering. Pure so the edge cases can be
 * unit tested: the origin is the raw touch point, so touching near the screen
 * edge never produces a phantom turn.
 */
export function stickFromDrag(
  dragX: number,
  travel = STICK_TRAVEL,
  deadzone = STICK_DEADZONE,
): StickDisplacement {
  const span = Math.max(1, travel);
  const knobX = Math.min(span, Math.max(-span, dragX));
  const raw = knobX / span;
  const magnitude = Math.max(0, (Math.abs(raw) - deadzone) / (1 - deadzone));
  return { knobX, steer: Math.sign(raw) * magnitude };
}
