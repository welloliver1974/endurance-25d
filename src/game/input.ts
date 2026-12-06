import type { InputState, KeyScheme } from '../game/types';

/**
 * Aggregates keyboard, touch and gamepad into a single InputState object,
 * polled once per frame by the simulation. No React state involved.
 */
class InputManager {
  readonly state: InputState = { steer: 0, throttle: 0, brake: 0 };
  readonly touch = { left: false, right: false, gas: false, brake: false, dragX: 0 };

  private keys = new Set<string>();
  private attached = false;
  private keyScheme: KeyScheme = 'wasd';

  attach(): void {
    if (this.attached || typeof window === 'undefined') return;
    this.attached = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.keys.clear();
  }

  setKeyScheme(scheme: KeyScheme): void {
    this.keyScheme = scheme;
  }

  setTouch(partial: Partial<InputManager['touch']>): void {
    Object.assign(this.touch, partial);
  }

  poll(): void {
    const steerArrows = this.keyScheme === 'arrows' || this.keyScheme === 'hybrid';
    const steerWasd = this.keyScheme === 'wasd' || this.keyScheme === 'hybrid';
    // Pedals: arrows only in "arrows" mode; W/S in "wasd" and "hybrid".
    const pedalArrows = this.keyScheme === 'arrows';
    const pedalWasd = this.keyScheme === 'wasd' || this.keyScheme === 'hybrid';

    let steer = 0;
    if ((steerArrows && this.keys.has('ArrowLeft')) || (steerWasd && this.keys.has('KeyA'))) steer -= 1;
    if ((steerArrows && this.keys.has('ArrowRight')) || (steerWasd && this.keys.has('KeyD'))) steer += 1;
    if (this.touch.left) steer -= 1;
    if (this.touch.right) steer += 1;
    if (Math.abs(this.touch.dragX) > 0.08) steer = this.touch.dragX;

    let throttle =
      (pedalArrows && this.keys.has('ArrowUp')) || (pedalWasd && this.keys.has('KeyW')) || this.touch.gas
        ? 1
        : 0;
    let brake =
      (pedalArrows && this.keys.has('ArrowDown')) || (pedalWasd && this.keys.has('KeyS')) || this.touch.brake
        ? 1
        : 0;

    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const axis = pad.axes[0] ?? 0;
      if (Math.abs(axis) > 0.14) steer = axis;
      if (pad.buttons[7]?.value > 0.2 || pad.buttons[0]?.pressed) throttle = 1;
      if (pad.buttons[6]?.value > 0.2 || pad.buttons[1]?.pressed) brake = 1;
      break;
    }

    this.state.steer = Math.max(-1, Math.min(1, steer));
    this.state.throttle = throttle;
    this.state.brake = brake;
  }

  reset(): void {
    this.touch.left = false;
    this.touch.right = false;
    this.touch.gas = false;
    this.touch.brake = false;
    this.touch.dragX = 0;
    this.keys.clear();
    this.state.steer = 0;
    this.state.throttle = 0;
    this.state.brake = 0;
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    const code = event.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      event.preventDefault();
    }
    this.keys.add(code);
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.touch.left = false;
    this.touch.right = false;
    this.touch.gas = false;
    this.touch.brake = false;
    this.touch.dragX = 0;
  };
}

export const input = new InputManager();
