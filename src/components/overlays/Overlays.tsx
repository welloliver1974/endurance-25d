'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ACHIEVEMENTS } from '@/game/achievements';
import { computeDayConfig } from '@/game/days';
import { dayName } from '@/i18n/dayNames';
import { t } from '@/i18n/strings';
import { useGameStore } from '@/store/gameStore';
import { APP_BUILD, APP_VERSION } from '@/utils/version';

function Btn({
  children,
  onClick,
  variant = 'ghost',
  disabled,
  className = '',
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  className?: string;
}) {
  const styles =
    variant === 'primary'
      ? 'menu-btn-primary'
      : variant === 'danger'
        ? 'menu-btn-danger'
        : 'menu-btn-ghost';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`menu-btn ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

function Scrim({ children, dim = 0.82 }: { children: ReactNode; dim?: number }) {
  return (
    <div
      className="overlay-screen"
      style={{ background: `radial-gradient(120% 120% at 50% 0%, rgba(8,12,22,${dim * 0.72}) 0%, rgba(5,8,15,${dim}) 65%, rgba(3,5,10,0.96) 100%)` }}
    >
      {children}
    </div>
  );
}

function PanelFrame({
  title,
  subtitle,
  onBack,
  children,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  children: ReactNode;
}) {
  const lang = useGameStore((s) => s.settings.language);
  return (
    <Scrim dim={0.9}>
      <div className="overlay-inner">
        <div className="panel panel-scroll animate-float-in">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">{title}</h2>
              {subtitle && <p className="panel-subtitle">{subtitle}</p>}
            </div>
            {onBack && (
              <button type="button" onClick={onBack} className="menu-btn menu-btn-ghost px-4 py-2 text-sm">
                {t(lang, 'common.back')}
              </button>
            )}
          </div>
          <div className="panel-body">{children}</div>
        </div>
      </div>
    </Scrim>
  );
}

function TitleScreen() {
  const lang = useGameStore((s) => s.settings.language);
  const progress = useGameStore((s) => s.progress);
  const best = useGameStore((s) => s.records[0]?.score ?? 0);
  const recordCount = useGameStore((s) => s.records.length);
  const startCampaign = useGameStore((s) => s.startCampaign);
  const startEndless = useGameStore((s) => s.startEndless);
  const setMenuScreen = useGameStore((s) => s.setMenuScreen);

  return (
    <div className="title-screen">
      <div className="title-scrim" />
      <div className="title-stage relative z-10">
        <div className="title-center">
          <div className="title-brand">
            <div className="logo">
              <span className="logo-kicker">ENDURANCE</span>
              <span className="logo-main">
                25<span className="logo-d">D</span>
              </span>
              <span className="logo-stripe" />
            </div>
            <p className="title-tagline">{t(lang, 'title.tagline')}</p>
          </div>

          <div className="title-menu">
            <div className="title-actions">
              <Btn variant="primary" onClick={startCampaign}>
                <span className="btn-arrow">▶</span> {t(lang, 'title.campaign')}
              </Btn>
              <Btn
                onClick={startEndless}
                disabled={!progress.endlessUnlocked}
                className={!progress.endlessUnlocked ? 'opacity-55' : ''}
              >
                {t(lang, 'title.endless')}
                {!progress.endlessUnlocked && (
                  <span className="ml-2 text-[10px] uppercase tracking-wide opacity-70">
                    · {t(lang, 'title.endlessLocked')}
                  </span>
                )}
              </Btn>
              <div className="title-grid">
                <Btn onClick={() => setMenuScreen('practice')}>{t(lang, 'title.practice')}</Btn>
                <Btn onClick={() => setMenuScreen('how_to_play')}>{t(lang, 'title.howTo')}</Btn>
                <Btn onClick={() => setMenuScreen('records')}>{t(lang, 'title.records')}</Btn>
                <Btn onClick={() => setMenuScreen('achievements')}>{t(lang, 'title.achievements')}</Btn>
              </div>
              <Btn onClick={() => setMenuScreen('settings')}>⚙ {t(lang, 'title.settings')}</Btn>
            </div>

            <div className="title-stats">
              <span>
                {t(lang, 'title.best')} <strong className="text-amber">{best > 0 ? best.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US') : '—'}</strong>
              </span>
              <span className="text-white/20">|</span>
              <span>
                {t(lang, 'title.records')} {recordCount}/5
              </span>
            </div>
          </div>
        </div>

        <div className="title-footer">
          <span>{t(lang, 'title.footer')}</span>
          <span className="text-white/35">
            v{APP_VERSION} · {APP_BUILD}
          </span>
        </div>
      </div>
    </div>
  );
}

function HowToScreen() {
  const lang = useGameStore((s) => s.settings.language);
  const setMenuScreen = useGameStore((s) => s.setMenuScreen);
  const day1 = computeDayConfig(1);
  const day5 = computeDayConfig(5);
  return (
    <PanelFrame
      title={t(lang, 'howTo.title')}
      onBack={() => setMenuScreen('title')}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <div className="info-card md:col-span-2">
          <p>{t(lang, 'howTo.objective')}</p>
        </div>
        <div className="info-card">
          <h3>⌨ {t(lang, 'title.howTo')}</h3>
          <p>{t(lang, 'howTo.keyboard')}</p>
        </div>
        <div className="info-card">
          <h3>✦ TOUCH</h3>
          <p>{t(lang, 'howTo.touch')}</p>
        </div>
        <div className="info-card md:col-span-2 border-amber/30">
          <p>{t(lang, 'howTo.tip')}</p>
        </div>
        <div className="md:col-span-2 flex flex-wrap gap-2 text-[11px] uppercase tracking-widest text-white/55">
          <span className="chip">DAY 1 · {day1.target} CARS · {day1.duration}s</span>
          <span className="chip">DAYS 2–5 · {day5.target} CARS · {day5.duration}s</span>
          <span className="chip">5 BIOMES</span>
          <span className="chip">TROPHY</span>
        </div>
      </div>
    </PanelFrame>
  );
}

function PracticeScreen() {
  const lang = useGameStore((s) => s.settings.language);
  const unlocked = useGameStore((s) => s.progress.highestDayUnlocked);
  const setMenuScreen = useGameStore((s) => s.setMenuScreen);
  const startPractice = useGameStore((s) => s.startPractice);

  return (
    <PanelFrame
      title={t(lang, 'practice.title')}
      subtitle={t(lang, 'practice.subtitle')}
      onBack={() => setMenuScreen('title')}
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[1, 2, 3, 4, 5].map((day) => {
          const config = computeDayConfig(day);
          const locked = day > unlocked;
          return (
            <button
              key={day}
              type="button"
              disabled={locked}
              onClick={() => startPractice(day)}
              className={`day-card ${locked ? 'day-card-locked' : ''}`}
            >
              <span className="day-card-top">
                <span className="day-card-number">{day}</span>
                <span className="day-card-weather">
                  {config.snowEnabled ? '❄' : config.city ? '▦' : config.fogEnabled ? '≋' : '☀'}
                </span>
              </span>
              <span className="day-card-name">{dayName(day, lang)}</span>
              <span className="day-card-meta">
                {config.target} · {config.duration}s
              </span>
              <span className="day-card-state">
                {locked ? `🔒 ${t(lang, 'practice.locked')}` : t(lang, 'practice.start')}
              </span>
            </button>
          );
        })}
      </div>
    </PanelFrame>
  );
}

function RecordsScreen() {
  const lang = useGameStore((s) => s.settings.language);
  const records = useGameStore((s) => s.records);
  const stats = useGameStore((s) => s.stats);
  const setMenuScreen = useGameStore((s) => s.setMenuScreen);
  return (
    <PanelFrame title={t(lang, 'records.title')} onBack={() => setMenuScreen('title')}>
      {records.length === 0 ? (
        <p className="empty-note">{t(lang, 'records.empty')}</p>
      ) : (
        <table className="records-table">
          <thead>
            <tr>
              <th>#</th>
              <th>{t(lang, 'records.score')}</th>
              <th>{t(lang, 'records.day')}</th>
              <th>{t(lang, 'records.cars')}</th>
              <th className="hidden sm:table-cell">DATE</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record, i) => (
              <tr key={`${record.date}-${i}`}>
                <td className="text-amber">{String(i + 1).padStart(2, '0')}</td>
                <td className="font-bold">{record.score.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')}</td>
                <td>{record.day}</td>
                <td>{record.cars}</td>
                <td className="hidden sm:table-cell text-white/45">{record.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] uppercase tracking-widest text-white/55">
        <div className="stat-pill">
          <span className="block text-lg font-bold text-white">{stats.totalCarsPassed}</span>
          TOTAL CARS
        </div>
        <div className="stat-pill">
          <span className="block text-lg font-bold text-white">{stats.totalRuns}</span>
          RUNS
        </div>
        <div className="stat-pill">
          <span className="block text-lg font-bold text-white">{stats.bestSpeedKmh}</span>
          BEST KM/H
        </div>
      </div>
    </PanelFrame>
  );
}

function AchievementsScreen() {
  const lang = useGameStore((s) => s.settings.language);
  const unlocked = useGameStore((s) => s.achievements);
  const setMenuScreen = useGameStore((s) => s.setMenuScreen);
  const set = new Set(unlocked);
  return (
    <PanelFrame title={t(lang, 'achievements.title')} onBack={() => setMenuScreen('title')}>
      <div className="grid gap-2 sm:grid-cols-2">
        {ACHIEVEMENTS.map((achievement) => {
          const has = set.has(achievement.id);
          return (
            <div
              key={achievement.id}
              className={`achievement-card ${has ? 'achievement-unlocked' : ''}`}
            >
              <span className="achievement-icon">{has ? achievement.icon : '🔒'}</span>
              <div>
                <div className="text-sm font-bold uppercase tracking-wide">
                  {lang === 'pt' ? achievement.title.pt : achievement.title.en}
                </div>
                <div className="text-xs text-white/55">
                  {lang === 'pt' ? achievement.description.pt : achievement.description.en}
                </div>
              </div>
              <span className="achievement-state">
                {has ? t(lang, 'achievements.unlocked') : t(lang, 'achievements.locked')}
              </span>
            </div>
          );
        })}
      </div>
    </PanelFrame>
  );
}

function SettingsScreen() {
  const lang = useGameStore((s) => s.settings.language);
  const settings = useGameStore((s) => s.settings);
  const setMenuScreen = useGameStore((s) => s.setMenuScreen);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const setMuted = useGameStore((s) => s.setMuted);
  const setVolume = useGameStore((s) => s.setVolume);
  const setHaptics = useGameStore((s) => s.setHaptics);
  const setQuality = useGameStore((s) => s.setQuality);
  const setControlScheme = useGameStore((s) => s.setControlScheme);
  const setKeyScheme = useGameStore((s) => s.setKeyScheme);
  const setSpeedMode = useGameStore((s) => s.setSpeedMode);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <PanelFrame title={t(lang, 'settings.title')} onBack={() => setMenuScreen('title')}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="setting-row">
          <span>{t(lang, 'settings.language')}</span>
          <div className="segmented">
            <button type="button" className={lang === 'pt' ? 'on' : ''} onClick={() => setLanguage('pt')}>
              PT
            </button>
            <button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => setLanguage('en')}>
              EN
            </button>
          </div>
        </div>

        <div className="setting-row">
          <span>{t(lang, 'settings.volume')}</span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              onChange={(event) => setVolume(Number(event.target.value) / 100)}
              className="settings-range"
              aria-label={t(lang, 'settings.volume')}
            />
            <span className="w-8 text-right text-xs text-white/60">{Math.round(settings.volume * 100)}</span>
          </div>
        </div>

        <div className="setting-row">
          <span>{t(lang, 'settings.mute')}</span>
          <button
            type="button"
            className={`toggle ${settings.isMuted ? 'on' : ''}`}
            onClick={() => setMuted(!settings.isMuted)}
            aria-pressed={settings.isMuted}
          >
            <span />
          </button>
        </div>

        <div className="setting-row">
          <span>{t(lang, 'settings.haptics')}</span>
          <button
            type="button"
            className={`toggle ${settings.hapticsEnabled ? 'on' : ''}`}
            onClick={() => setHaptics(!settings.hapticsEnabled)}
            aria-pressed={settings.hapticsEnabled}
          >
            <span />
          </button>
        </div>

        <div className="setting-row">
          <span>{t(lang, 'settings.quality')}</span>
          <div className="segmented">
            <button
              type="button"
              className={settings.graphicsQuality === 'high' ? 'on' : ''}
              onClick={() => setQuality('high')}
            >
              {t(lang, 'settings.high')}
            </button>
            <button
              type="button"
              className={settings.graphicsQuality === 'low' ? 'on' : ''}
              onClick={() => setQuality('low')}
            >
              {t(lang, 'settings.low')}
            </button>
          </div>
        </div>

        <div className="setting-row">
          <span>{t(lang, 'settings.controls')}</span>
          <div className="segmented">
            <button
              type="button"
              className={settings.controlScheme === 'drag' ? 'on' : ''}
              onClick={() => setControlScheme('drag')}
            >
              {t(lang, 'settings.drag')}
            </button>
            <button
              type="button"
              className={settings.controlScheme === 'buttons' ? 'on' : ''}
              onClick={() => setControlScheme('buttons')}
            >
              {t(lang, 'settings.buttons')}
            </button>
          </div>
        </div>

        <div className="setting-row">
          <span>{t(lang, 'settings.keyboard')}</span>
          <div className="segmented">
            <button
              type="button"
              className={settings.keyScheme === 'wasd' ? 'on' : ''}
              onClick={() => setKeyScheme('wasd')}
            >
              {t(lang, 'settings.keysWasd')}
            </button>
            <button
              type="button"
              className={settings.keyScheme === 'arrows' ? 'on' : ''}
              onClick={() => setKeyScheme('arrows')}
            >
              {t(lang, 'settings.keysArrows')}
            </button>
            <button
              type="button"
              className={settings.keyScheme === 'hybrid' ? 'on' : ''}
              onClick={() => setKeyScheme('hybrid')}
            >
              {t(lang, 'settings.keysHybrid')}
            </button>
          </div>
        </div>

        <div className="setting-row">
          <span>{t(lang, 'settings.speed')}</span>
          <div className="segmented">
            <button
              type="button"
              className={settings.speedMode === 'inertia' ? 'on' : ''}
              onClick={() => setSpeedMode('inertia')}
            >
              {t(lang, 'settings.speedInertia')}
            </button>
            <button
              type="button"
              className={settings.speedMode === 'coast' ? 'on' : ''}
              onClick={() => setSpeedMode('coast')}
            >
              {t(lang, 'settings.speedCoast')}
            </button>
          </div>
        </div>

        <div className="md:col-span-2 mt-1 flex flex-col gap-2 border-t border-white/10 pt-3">
          {!confirm ? (
            <Btn
              variant="danger"
              onClick={() => {
                setConfirm(true);
                setDone(false);
              }}
            >
              {t(lang, 'settings.reset')}
            </Btn>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-danger">{t(lang, 'settings.resetConfirm')}</span>
              <Btn
                variant="danger"
                onClick={() => {
                  resetProgress();
                  setConfirm(false);
                  setDone(true);
                }}
              >
                {t(lang, 'common.yes')}
              </Btn>
              <Btn onClick={() => setConfirm(false)}>{t(lang, 'common.no')}</Btn>
            </div>
          )}
          {done && <span className="text-xs text-success">{t(lang, 'settings.resetDone')}</span>}
          <span className="text-[10px] uppercase tracking-widest text-white/35">
            {t(lang, 'settings.credits')} · v{APP_VERSION} · {APP_BUILD}
          </span>
        </div>
      </div>
    </PanelFrame>
  );
}

function PausePanel() {
  const lang = useGameStore((s) => s.settings.language);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const retryDay = useGameStore((s) => s.retryDay);
  const quitToMenu = useGameStore((s) => s.quitToMenu);
  const settings = useGameStore((s) => s.settings);
  const setMuted = useGameStore((s) => s.setMuted);
  const setVolume = useGameStore((s) => s.setVolume);

  return (
    <Scrim dim={0.72}>
      <div className="overlay-inner items-center">
        <div className="panel w-full max-w-sm animate-float-in">
          <h2 className="panel-title text-center">{t(lang, 'pause.title')}</h2>
          <div className="mt-4 flex flex-col gap-2">
            <Btn variant="primary" onClick={resumeGame}>
              {t(lang, 'pause.resume')}
            </Btn>
            <Btn onClick={retryDay}>{t(lang, 'pause.restart')}</Btn>
            <div className="setting-row mt-1">
              <span>{t(lang, 'settings.volume')}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                onChange={(event) => setVolume(Number(event.target.value) / 100)}
                className="settings-range"
                aria-label={t(lang, 'settings.volume')}
              />
            </div>
            <div className="flex gap-2">
              <Btn onClick={() => setMuted(!settings.isMuted)} className="flex-1">
                {settings.isMuted ? '🔇' : '🔊'} {t(lang, 'settings.mute')}
              </Btn>
              <Btn onClick={quitToMenu} className="flex-1">
                {t(lang, 'pause.quit')}
              </Btn>
            </div>
          </div>
        </div>
      </div>
    </Scrim>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="result-stat">
      <span className="text-[10px] uppercase tracking-[0.18em] text-white/45">{label}</span>
      <span className="text-lg font-bold text-white">{value}</span>
    </div>
  );
}

function DayClearPanel() {
  const lang = useGameStore((s) => s.settings.language);
  const result = useGameStore((s) => s.lastResult);
  const mode = useGameStore((s) => s.mode);
  const nextDay = useGameStore((s) => s.nextDay);
  const retryDay = useGameStore((s) => s.retryDay);
  const quitToMenu = useGameStore((s) => s.quitToMenu);
  if (!result) return null;
  const practice = mode === 'practice';

  return (
    <Scrim dim={0.78}>
      <div className="overlay-inner items-center">
        <div className="panel w-full max-w-md animate-float-in">
          <div className="text-center">
            <span className="result-kicker">DAY {result.day} CLEAR</span>
            <h2 className="panel-title">{t(lang, 'dayClear.title')}</h2>
            <p className="panel-subtitle">{t(lang, 'dayClear.subtitle')}</p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Stat
              label={t(lang, 'dayClear.cars')}
              value={`${result.carsPassed}/${result.carsTarget}`}
            />
            <Stat
              label={t(lang, 'dayClear.score')}
              value={result.score.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')}
            />
            <Stat label={t(lang, 'dayClear.time')} value={`${result.timeLeft.toFixed(1)}s`} />
            <Stat
              label={result.clean ? t(lang, 'dayClear.clean') : t(lang, 'dayClear.collisions')}
              value={result.clean ? '✓' : String(result.collisions)}
            />
          </div>
          <div className="mt-5 flex flex-col gap-2">
            {!practice && (
              <Btn variant="primary" onClick={nextDay}>
                {t(lang, 'dayClear.next').replace('{day}', String(result.day + 1))} ▶
              </Btn>
            )}
            {practice && <Btn variant="primary" onClick={retryDay}>{t(lang, 'pause.restart')}</Btn>}
            <div className="grid grid-cols-2 gap-2">
              {!practice && <Btn onClick={retryDay}>{t(lang, 'pause.restart')}</Btn>}
              <Btn onClick={quitToMenu} className={practice ? 'col-span-2' : ''}>
                {t(lang, 'dayClear.menu')}
              </Btn>
            </div>
          </div>
        </div>
      </div>
    </Scrim>
  );
}

function GameOverPanel() {
  const lang = useGameStore((s) => s.settings.language);
  const result = useGameStore((s) => s.lastResult);
  const mode = useGameStore((s) => s.mode);
  const retryDay = useGameStore((s) => s.retryDay);
  const startCampaign = useGameStore((s) => s.startCampaign);
  const quitToMenu = useGameStore((s) => s.quitToMenu);
  if (!result) return null;
  const practice = mode === 'practice';

  return (
    <Scrim dim={0.82}>
      <div className="overlay-inner items-center">
        <div className="panel w-full max-w-md animate-float-in border-danger/30">
          <div className="text-center">
            <span className="result-kicker text-danger">TIME UP</span>
            <h2 className="panel-title">{t(lang, 'gameOver.title')}</h2>
            <p className="panel-subtitle">{t(lang, 'gameOver.subtitle')}</p>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Stat
              label={t(lang, 'gameOver.cars')}
              value={`${result.carsPassed}/${result.carsTarget}`}
            />
            <Stat label={t(lang, 'gameOver.target')} value={String(result.carsTarget)} />
            <Stat
              label={t(lang, 'gameOver.score')}
              value={result.score.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')}
            />
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <Btn variant="primary" onClick={retryDay}>
              ↺ {t(lang, 'gameOver.retry')}
            </Btn>
            {!practice && <Btn onClick={startCampaign}>{t(lang, 'gameOver.restart')}</Btn>}
            <Btn onClick={quitToMenu}>{t(lang, 'gameOver.menu')}</Btn>
          </div>
        </div>
      </div>
    </Scrim>
  );
}

function TrophyPanel() {
  const lang = useGameStore((s) => s.settings.language);
  const result = useGameStore((s) => s.lastResult);
  const startEndless = useGameStore((s) => s.startEndless);
  const quitToMenu = useGameStore((s) => s.quitToMenu);

  return (
    <Scrim dim={0.86}>
      <div className="overlay-inner items-center">
        <div className="panel trophy-panel w-full max-w-md animate-float-in">
          <div className="trophy-badge">
            <span>★</span>
          </div>
          <h2 className="panel-title text-center">{t(lang, 'trophy.title')}</h2>
          <p className="panel-subtitle text-center">{t(lang, 'trophy.subtitle')}</p>
          <div className="mt-3">
            <Stat
              label={t(lang, 'trophy.score')}
              value={(result?.score ?? 0).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')}
            />
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <Btn variant="primary" onClick={startEndless}>
              ∞ {t(lang, 'trophy.endless')}
            </Btn>
            <Btn onClick={quitToMenu}>{t(lang, 'trophy.menu')}</Btn>
          </div>
        </div>
      </div>
    </Scrim>
  );
}

function Toast() {
  const toast = useGameStore((s) => s.toast);
  const clearToast = useGameStore((s) => s.clearToast);
  const lang = useGameStore((s) => s.settings.language);
  const def = ACHIEVEMENTS.find((achievement) => achievement.id === toast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => clearToast(), 3800);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast || !def) return null;
  return (
    <div className="toast-achievement">
      <span className="text-xl text-amber">{def.icon}</span>
      <div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-amber">ACHIEVEMENT</div>
        <div className="text-sm font-bold uppercase tracking-wide">
          {lang === 'pt' ? def.title.pt : def.title.en}
        </div>
      </div>
    </div>
  );
}

export function Overlays() {
  const status = useGameStore((s) => s.status);
  const menuScreen = useGameStore((s) => s.menuScreen);
  const hydrated = useGameStore((s) => s.hydrated);

  if (status === 'loading' || !hydrated) {
    return (
      <Scrim dim={1}>
        <div className="overlay-inner items-center">
          <div className="flex flex-col items-center gap-4">
            <div className="logo logo-loading">
              <span className="logo-kicker">ENDURANCE</span>
              <span className="logo-main">
                25<span className="logo-d">D</span>
              </span>
            </div>
            <div className="loading-bar">
              <span />
            </div>
            <span className="text-[10px] uppercase tracking-[0.35em] text-white/45">LOADING</span>
          </div>
        </div>
      </Scrim>
    );
  }

  let screen: ReactNode = null;
  if (status === 'title') {
    if (menuScreen === 'how_to_play') screen = <HowToScreen />;
    else if (menuScreen === 'practice') screen = <PracticeScreen />;
    else if (menuScreen === 'records') screen = <RecordsScreen />;
    else if (menuScreen === 'achievements') screen = <AchievementsScreen />;
    else if (menuScreen === 'settings') screen = <SettingsScreen />;
    else screen = <TitleScreen />;
  } else if (status === 'paused') {
    screen = <PausePanel />;
  } else if (status === 'day_clear') {
    screen = <DayClearPanel />;
  } else if (status === 'game_over') {
    screen = <GameOverPanel />;
  } else if (status === 'trophy') {
    screen = <TrophyPanel />;
  }

  return (
    <>
      {screen}
      <Toast />
    </>
  );
}
