'use client';

import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { input } from '@/game/input';
import { useGameStore } from '@/store/gameStore';
import { sound } from '@/utils/soundEngine';

type TouchKey = 'left' | 'right' | 'gas' | 'brake';

export function MobileControls() {
  const controlScheme = useGameStore((s) => s.settings.controlScheme);
  const status = useGameStore((s) => s.status);
  const [touch, setTouch] = useState(false);
  const dragStart = useRef<number | null>(null);
  const dragPointer = useRef<number | null>(null);

  useEffect(() => {
    const coarse =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    setTouch(coarse);
  }, []);

  useEffect(() => {
    const reset = () => {
      input.setTouch({ left: false, right: false, gas: false, brake: false, dragX: 0 });
      dragStart.current = null;
      dragPointer.current = null;
    };
    window.addEventListener('blur', reset);
    window.addEventListener('pointercancel', reset);
    return () => {
      window.removeEventListener('blur', reset);
      window.removeEventListener('pointercancel', reset);
    };
  }, []);

  if (!touch) return null;

  const active = status === 'playing' || status === 'countdown';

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

  const onDragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!active) return;
    sound.init();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragPointer.current = event.pointerId;
    dragStart.current = event.clientX;
    input.setTouch({ dragX: 0 });
  };

  const onDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragPointer.current !== event.pointerId || dragStart.current === null) return;
    const delta = (event.clientX - dragStart.current) / 74;
    input.setTouch({ dragX: Math.max(-1, Math.min(1, delta)) });
  };

  const onDragEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragPointer.current !== event.pointerId) return;
    dragPointer.current = null;
    dragStart.current = null;
    input.setTouch({ dragX: 0 });
  };

  return (
    <div className={`absolute inset-0 z-20 ${active ? '' : 'pointer-events-none opacity-40'}`}>
      <div className="hud-touch safe-bottom flex h-full items-end justify-between px-3 pb-2 sm:px-5">
        {controlScheme === 'drag' ? (
          <div
            className="touch-drag-zone"
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
          >
            <span className="touch-drag-hint">↔</span>
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <button type="button" className="touch-btn" aria-label="Left" {...holdProps('left')}>
              ◀
            </button>
            <button type="button" className="touch-btn" aria-label="Right" {...holdProps('right')}>
              ▶
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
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
