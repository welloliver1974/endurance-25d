'use client';

import { useEffect, useRef, useState } from 'react';
import { dayName } from '@/i18n/dayNames';
import { t } from '@/i18n/strings';
import { useGameStore } from '@/store/gameStore';
import { sim } from '@/utils/simBus';

function formatClock(seconds: number): string {
  const clamped = Math.max(0, seconds);
  if (clamped < 10) return clamped.toFixed(1);
  return String(Math.ceil(clamped));
}

export function HUD() {
  const lang = useGameStore((s) => s.settings.language);
  const status = useGameStore((s) => s.status);
  const isMuted = useGameStore((s) => s.settings.isMuted);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const setMuted = useGameStore((s) => s.setMuted);

  const dayRef = useRef<HTMLSpanElement>(null);
  const phaseRef = useRef<HTMLSpanElement>(null);
  const weatherRef = useRef<HTMLSpanElement>(null);
  const passRef = useRef<HTMLSpanElement>(null);
  const targetRef = useRef<HTMLSpanElement>(null);
  const passBarRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLSpanElement>(null);
  const speedRef = useRef<HTMLSpanElement>(null);
  const gearRef = useRef<HTMLSpanElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const timeBarRef = useRef<HTMLDivElement>(null);
  const clockWrapRef = useRef<HTMLDivElement>(null);
  const [countdown, setCountdown] = useState(0);
  const [showGo, setShowGo] = useState(false);
  const lastInteger = useRef(-1);
  const wasCountdown = useRef(false);
  const goTimer = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    let frame = 0;

    const loop = () => {
      frame += 1;
      if (frame % 2 === 0) {
        if (dayRef.current) dayRef.current.textContent = String(sim.day);
        if (phaseRef.current) phaseRef.current.textContent = dayName(sim.day, lang);
        if (weatherRef.current) {
          const icon =
            sim.weather === 'snow' ? '❄' : sim.weather === 'fog' ? '≋' : sim.light > 1.5 ? '☾' : '☀';
          weatherRef.current.textContent = icon;
        }
        if (passRef.current) passRef.current.textContent = String(sim.carsPassed);
        if (targetRef.current) targetRef.current.textContent = String(sim.carsTarget);
        if (passBarRef.current) {
          const pct = sim.carsTarget > 0 ? Math.min(100, (sim.carsPassed / sim.carsTarget) * 100) : 0;
          passBarRef.current.style.width = `${pct}%`;
        }
        if (scoreRef.current) {
          scoreRef.current.textContent = sim.status === 'title' ? '0' : sim.score.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US');
        }
        if (speedRef.current) speedRef.current.textContent = String(Math.round(sim.speedKmh));
        if (gearRef.current) gearRef.current.textContent = sim.speedKmh < 2 ? 'N' : String(sim.gear + 1);
        if (clockRef.current) clockRef.current.textContent = formatClock(sim.timeLeft);
        if (timeBarRef.current) {
          const pct = sim.timeTotal > 0 ? Math.max(0, Math.min(100, (sim.timeLeft / sim.timeTotal) * 100)) : 0;
          timeBarRef.current.style.width = `${pct}%`;
          timeBarRef.current.style.background = sim.lowTime ? '#FF3B30' : 'rgba(255,176,32,0.9)';
        }
        if (clockWrapRef.current) {
          clockWrapRef.current.classList.toggle('hud-low', sim.lowTime);
        }
      }

      const cd = sim.status === 'countdown' ? Math.max(1, Math.ceil(sim.countdown)) : 0;
      if (cd !== lastInteger.current) {
        lastInteger.current = cd;
        setCountdown(cd);
      }
      if (sim.status === 'playing' && wasCountdown.current) {
        wasCountdown.current = false;
        setShowGo(true);
        if (goTimer.current) window.clearTimeout(goTimer.current);
        goTimer.current = window.setTimeout(() => setShowGo(false), 750);
      }
      if (sim.status === 'countdown') wasCountdown.current = true;
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      if (goTimer.current) window.clearTimeout(goTimer.current);
    };
  }, [lang]);

  const visible = status === 'playing' || status === 'countdown' || status === 'paused';

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-10 select-none transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden={!visible}
    >
      <div className="hud-top safe-top flex items-start justify-between px-3 pt-2 sm:px-5">
        <div className="min-w-[38%]">
          <div className="hud-card">
            <div className="flex items-baseline gap-2">
              <span className="hud-label">DAY</span>
              <span ref={dayRef} className="hud-day">
                1
              </span>
              <span ref={phaseRef} className="hud-sub italic">
                Blue Coast
              </span>
              <span ref={weatherRef} className="hud-weather">
                ☀
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="hud-label">PASS</span>
              <span className="hud-pass">
                <span ref={passRef}>0</span>
                <span className="text-white/40">/</span>
                <span ref={targetRef}>150</span>
              </span>
            </div>
            <div className="hud-bar mt-1">
              <div ref={passBarRef} className="hud-bar-fill bg-[#35D07F]" style={{ width: '0%' }} />
            </div>
          </div>
        </div>

        <div ref={clockWrapRef} className="hud-clock">
          <div className="hud-label text-center">TIME</div>
          <span ref={clockRef} className="hud-clock-value">
            85
          </span>
          <div className="hud-bar mt-0.5 w-24">
            <div ref={timeBarRef} className="hud-bar-fill" style={{ width: '100%' }} />
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="hud-card text-right">
            <div className="hud-label">SCORE</div>
            <span ref={scoreRef} className="hud-score">
              0
            </span>
          </div>
          <div className="pointer-events-auto flex gap-1.5">
            <button
              type="button"
              onClick={() => setMuted(!isMuted)}
              className="hud-icon-btn"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? '🔇' : '🔊'}
            </button>
            <button
              type="button"
              onClick={pauseGame}
              className="hud-icon-btn"
              aria-label={t(lang, 'pause.title')}
            >
              ❚❚
            </button>
          </div>
        </div>
      </div>

      <div className="hud-speed-cluster absolute bottom-0 left-0 flex items-end gap-2 px-3 pb-2 sm:px-5 sm:pb-4">
        <div className="hud-speed">
          <span ref={speedRef} className="hud-speed-value">
            0
          </span>
        </div>
        <div className="mb-1.5 flex flex-col items-center">
          <span className="hud-label">km/h</span>
          <div className="hud-gear">
            <span className="text-[9px] opacity-60">GEAR</span>
            <span ref={gearRef} className="hud-gear-value">
              N
            </span>
          </div>
        </div>
      </div>

      {(countdown > 0 || showGo) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="countdown-pop">
            {showGo ? (
              <span key="go" className="countdown-go">GO</span>
            ) : (
              <span key={countdown} className="countdown-number">{countdown}</span>
            )}
          </div>
          {!showGo && (
            <div className="countdown-day">
              DAY {sim.day} · {dayName(sim.day, lang).toUpperCase()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
