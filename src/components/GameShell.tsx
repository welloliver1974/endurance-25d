'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { HUD } from '@/components/game/HUD';
import { MobileControls } from '@/components/game/MobileControls';
import { Overlays } from '@/components/overlays/Overlays';
import { engine } from '@/game/engine';
import { input } from '@/game/input';
import { t } from '@/i18n/strings';
import { useGameStore } from '@/store/gameStore';
import { sim } from '@/utils/simBus';
import { sound } from '@/utils/soundEngine';

const GameCanvas = dynamic(() => import('@/components/game/GameCanvas'), {
  ssr: false,
  loading: () => null,
});

export default function GameShell() {
  const lang = useGameStore((s) => s.settings.language);
  const keyScheme = useGameStore((s) => s.settings.keyScheme);
  const speedMode = useGameStore((s) => s.settings.speedMode);
  const [portrait, setPortrait] = useState(false);
  const [dismissedRotate, setDismissedRotate] = useState(false);

  useEffect(() => {
    input.setKeyScheme(keyScheme);
  }, [keyScheme]);

  useEffect(() => {
    engine.setSpeedMode(speedMode);
  }, [speedMode]);

  useEffect(() => {
    input.attach();
    const store = useGameStore.getState();
    store.hydrate();
    const showcaseParam = Number(new URLSearchParams(window.location.search).get('showcase'));
    const showcaseDay =
      Number.isFinite(showcaseParam) && showcaseParam >= 1 && showcaseParam <= 5
        ? showcaseParam
        : 1;
    engine.showcase(showcaseDay);
    useGameStore.getState().finishLoading();

    if (process.env.NODE_ENV !== 'production') {
      (window as unknown as Record<string, unknown>).__endurance = { engine, sim, store: useGameStore };
    }

    const checkOrientation = () => {
      const coarse =
        window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      setPortrait(coarse && window.innerHeight > window.innerWidth * 1.02);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    const nativeShell =
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'file:' ||
      window.location.hostname === 'tauri.localhost' ||
      '__TAURI_INTERNALS__' in window;
    if (!nativeShell && 'serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    }

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const store = useGameStore.getState();
      if (event.code === 'KeyM') {
        sound.init();
        store.setMuted(!store.settings.isMuted);
        return;
      }
      if (event.code === 'KeyP' || event.code === 'Escape') {
        if (store.status === 'playing') {
          event.preventDefault();
          store.pauseGame();
        } else if (store.status === 'paused') {
          event.preventDefault();
          store.resumeGame();
        } else if (store.status === 'title' && store.menuScreen !== 'title') {
          event.preventDefault();
          store.setMenuScreen('title');
        }
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        const store = useGameStore.getState();
        if (store.status === 'playing') store.pauseGame();
      }
    };

    const unlockAudio = () => sound.init();

    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointerdown', unlockAudio);
      input.detach();
    };
  }, []);

  return (
    <main className="game-root">
      <div className="absolute inset-0 z-0">
        <GameCanvas />
      </div>

      <div className="vignette" />
      <HUD />
      <MobileControls />
      <Overlays />

      {portrait && !dismissedRotate && (
        <div className="rotate-screen">
          <div className="rotate-card">
            <span className="rotate-glyph">⟳</span>
            <h2>{t(lang, 'common.rotate')}</h2>
            <p>{t(lang, 'common.rotateSub')}</p>
            <button
              type="button"
              className="menu-btn menu-btn-ghost px-5 py-2 text-xs"
              onClick={() => setDismissedRotate(true)}
            >
              {t(lang, 'common.continueAnyway')}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
