'use client';

import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { input } from '@/game/input';
import { useGameStore } from '@/store/gameStore';
import { sound } from '@/utils/soundEngine';

type TouchKey = 'left' | 'right' | 'gas' | 'brake';

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

/** Full steering lock, in CSS pixels, measured from where the thumb landed. */
const STICK_TRAVEL = 36;
/** Ignore tiny thumb movements so the car does not twitch. */
const STICK_DEADZONE = 0.1;

export function MobileControls() {
  const controlScheme = useGameStore((s) => s.settings.controlScheme);
  const status = useGameStore((s) => s.status);
  const [touch, setTouch] = useState(false);

  const stickZone = useRef<HTMLDivElement>(null);
  const stickBase = useRef<HTMLDivElement>(null);
  const stickKnob = useRef<HTMLDivElement>(null);
  const stickPointer = useRef<number | null>(null);
  const stickOriginX = useRef(0);

  useEffect(() => {
    const coarse =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    setTouch(coarse);
  }, []);

  const clearStick = () => {
    stickPointer.current = null;
    input.setTouch({ dragX: 0 });
    if (stickZone.current) stickZone.current.classList.remove('active');
    if (stickBase.current) stickBase.current.classList.remove('active');
    if (stickKnob.current) stickKnob.current.style.transform = 'translateX(0px)';
  };

  useEffect(() => {
    const reset = () => {
      input.setTouch({ left: false, right: false, gas: false, brake: false, dragX: 0 });
      clearStick();
    };
    window.addEventListener('blur', reset);
    window.addEventListener('pointercancel', reset);
    return () => {
      window.removeEventListener('blur', reset);
      window.removeEventListener('pointercancel', reset);
    };
  }, []);

  const active = status === 'playing' || status === 'countdown';

  useEffect(() => {
    if (!active) {
      input.setTouch({ left: false, right: false, gas: false, brake: false, dragX: 0 });
      clearStick();
    }
  }, [active]);

  if (!touch) return null;

  const set = (key: TouchKey, value: boolean) => {
    if (value) sound.init();
    if (key === 'left') input.setTouch({ left: value });
    else if (key === 'right') input.setTouch({ right: value });
    else if (key === 'gas') input.setTouch({ gas: value });
    else input.setTouch({ brake: value });
  };

  const holdProps = (key: TouchKey) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      set(key, true);
    },
    onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      set(key, false);
    },
    onPointerCancel: () => set(key, false),
    onLostPointerCapture: () => set(key, false),
    onContextMenu: (event: ReactMouseEvent) => event.preventDefault(),
  });

  const steerFrom = (clientX: number) => {
    const dx = clamp(clientX - stickOriginX.current, -STICK_TRAVEL, STICK_TRAVEL);
    const raw = dx / STICK_TRAVEL;
    const magnitude = Math.max(0, (Math.abs(raw) - STICK_DEADZONE) / (1 - STICK_DEADZONE));
    input.setTouch({ dragX: Math.sign(raw) * magnitude });
    if (stickKnob.current) stickKnob.current.style.transform = `translateX(${dx}px)`;
  };

  const onStickDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!active || stickPointer.current !== null) return;
    event.preventDefault();
    sound.init();

    const zone = stickZone.current;
    const base = stickBase.current;
    if (!zone || !base) return;

    const rect = zone.getBoundingClientRect();
    const radius = Math.min(64, rect.width / 2, rect.height / 2);
    if (radius < 24) return;

    // Floating stick: the ring appears under the thumb, so it works whether the
    // player holds the phone with one hand or two.
    const originX = clamp(event.clientX - rect.left, radius, Math.max(radius, rect.width - radius));
    const originY = clamp(event.clientY - rect.top, radius, Math.max(radius, rect.height - radius));

    stickOriginX.current = rect.left + originX;
    stickPointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);

    base.style.left = `${originX}px`;
    base.style.top = `${originY}px`;
    base.classList.add('active');
    zone.classList.add('active');
    if (stickKnob.current) stickKnob.current.style.transform = 'translateX(0px)';
    steerFrom(event.clientX);
  };

  const onStickMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointer.current !== event.pointerId) return;
    event.preventDefault();
    steerFrom(event.clientX);
  };

  const onStickEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointer.current !== event.pointerId) return;
    clearStick();
  };

  const stickProps = {
    onPointerDown: onStickDown,
    onPointerMove: onStickMove,
    onPointerUp: onStickEnd,
    onPointerCancel: onStickEnd,
    onLostPointerCapture: onStickEnd,
    onContextMenu: (event: ReactMouseEvent) => event.preventDefault(),
  };

  return (
    <div className={`pointer-events-none absolute inset-0 z-20 ${active ? '' : 'opacity-40'}`}>
      <div className="hud-touch safe-bottom pointer-events-none flex h-full items-end justify-between px-3 pb-2 sm:px-5">
        {controlScheme === 'drag' ? (
          <div ref={stickZone} className="touch-stick-zone pointer-events-auto" {...stickProps}>
            <span className="touch-stick-hint" aria-hidden="true">
              <span className="touch-stick-hint-arrows">◀ ▶</span>
            </span>
            <div ref={stickBase} className="touch-stick-base" aria-hidden="true">
              <span ref={stickKnob} className="touch-stick-knob" />
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto flex items-end gap-2">
            <button type="button" className="touch-btn" aria-label="Left" {...holdProps('left')}>
              ◀
            </button>
            <button type="button" className="touch-btn" aria-label="Right" {...holdProps('right')}>
              ▶
            </button>
          </div>
        )}

        <div className="pointer-events-auto flex items-end gap-2">
          <button type="button" className="touch-btn touch-btn-brake" aria-label="Brake" {...holdProps('brake')}>
            <span className="touch-btn-label">BRAKE</span>
            ▼
          </button>
          <button type="button" className="touch-btn touch-btn-gas" aria-label="Accelerate" {...holdProps('gas')}>
            <span className="touch-btn-label">GAS</span>
            ▲
          </button>
        </div>
      </div>
    </div>
  );
}
