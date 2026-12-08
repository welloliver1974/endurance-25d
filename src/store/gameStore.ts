import { create } from 'zustand';
import { ACHIEVEMENT_IDS } from '@/game/achievements';
import { STORAGE_KEY } from '@/game/constants';
import { engine, stopEngine } from '@/game/engine';
import type {
  ControlScheme,
  DayResult,
  GameMode,
  GameStatus,
  GraphicsQuality,
  KeyScheme,
  SpeedMode,
} from '@/game/types';
import { sound } from '@/utils/soundEngine';

export interface Settings {
  language: 'pt' | 'en';
  isMuted: boolean;
  volume: number;
  hapticsEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  controlScheme: ControlScheme;
  /** Set once the 1.2.2 joystick default has been applied to an existing save. */
  controlSchemeV2: boolean;
  keyScheme: KeyScheme;
  speedMode: SpeedMode;
  /** Set once the 1.2.4 Inertia/Hold label fix has been applied to an existing save. */
  speedModeV2: boolean;
}

export interface Progress {
  highestDayUnlocked: number;
  endlessUnlocked: boolean;
  trophyEarned: boolean;
  tutorialSeen: boolean;
}

export interface RecordEntry {
  score: number;
  day: number;
  cars: number;
  date: string;
}

export interface Stats {
  totalCarsPassed: number;
  totalRuns: number;
  bestSpeedKmh: number;
}

export interface PersistedData {
  version: 1;
  settings: Settings;
  progress: Progress;
  records: RecordEntry[];
  achievements: string[];
  stats: Stats;
}

export type MenuScreen =
  | 'title'
  | 'how_to_play'
  | 'practice'
  | 'records'
  | 'achievements'
  | 'settings';

const DEFAULT_SETTINGS: Settings = {
  language: 'pt',
  isMuted: false,
  volume: 0.7,
  hapticsEnabled: true,
  graphicsQuality: 'high',
  controlScheme: 'drag',
  controlSchemeV2: true,
  keyScheme: 'wasd',
  speedMode: 'inertia',
  speedModeV2: true,
};

const DEFAULT_PROGRESS: Progress = {
  highestDayUnlocked: 1,
  endlessUnlocked: false,
  trophyEarned: false,
  tutorialSeen: false,
};

const DEFAULT_STATS: Stats = { totalCarsPassed: 0, totalRuns: 0, bestSpeedKmh: 0 };

const DEFAULT_DATA: PersistedData = {
  version: 1,
  settings: DEFAULT_SETTINGS,
  progress: DEFAULT_PROGRESS,
  records: [],
  achievements: [],
  stats: DEFAULT_STATS,
};

const num = (value: unknown, fallback: number, lo: number, hi: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(hi, Math.max(lo, value))
    : fallback;

const bool = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback;

function sanitize(raw: unknown): PersistedData {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_DATA };
  const data = raw as Record<string, unknown>;
  if (data.version !== 1) return { ...DEFAULT_DATA };

  const settingsRaw = (data.settings ?? {}) as Record<string, unknown>;
  // 1.2.2 ships the joystick as the default. Existing saves are migrated once
  // (buttons -> drag); after that the player's explicit choice is kept.
  const schemeMigrated = bool(settingsRaw.controlSchemeV2, false);
  const controlScheme: ControlScheme = schemeMigrated
    ? settingsRaw.controlScheme === 'buttons'
      ? 'buttons'
      : 'drag'
    : 'drag';
  // 1.2.4 fixes the Inertia/Hold labels: the old stored value was inverted
  // relative to what the player picked. Swap it once so the chosen option
  // keeps its meaning (old 'coast' was shown as Inércia, old 'hold' as Segurar).
  const speedMigrated = bool(settingsRaw.speedModeV2, false);
  const storedSpeed: SpeedMode = settingsRaw.speedMode === 'coast' ? 'coast' : 'inertia';
  const speedMode: SpeedMode = speedMigrated
    ? storedSpeed
    : storedSpeed === 'coast'
      ? 'inertia'
      : 'coast';
  const settings: Settings = {
    language: settingsRaw.language === 'en' ? 'en' : 'pt',
    isMuted: bool(settingsRaw.isMuted, DEFAULT_SETTINGS.isMuted),
    volume: num(settingsRaw.volume, DEFAULT_SETTINGS.volume, 0, 1),
    hapticsEnabled: bool(settingsRaw.hapticsEnabled, DEFAULT_SETTINGS.hapticsEnabled),
    graphicsQuality: settingsRaw.graphicsQuality === 'low' ? 'low' : 'high',
    controlScheme,
    controlSchemeV2: true,
    keyScheme:
      settingsRaw.keyScheme === 'arrows'
        ? 'arrows'
        : settingsRaw.keyScheme === 'hybrid'
          ? 'hybrid'
          : 'wasd',
    speedMode,
    speedModeV2: true,
  };

  const progressRaw = (data.progress ?? {}) as Record<string, unknown>;
  const progress: Progress = {
    highestDayUnlocked: Math.round(num(progressRaw.highestDayUnlocked, 1, 1, 5)),
    endlessUnlocked: bool(progressRaw.endlessUnlocked, false),
    trophyEarned: bool(progressRaw.trophyEarned, false),
    tutorialSeen: bool(progressRaw.tutorialSeen, false),
  };

  const recordsRaw = Array.isArray(data.records) ? data.records : [];
  const records: RecordEntry[] = recordsRaw
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      score: Math.round(num(item.score, 0, 0, 99_999_999)),
      day: Math.round(num(item.day, 1, 1, 999)),
      cars: Math.round(num(item.cars, 0, 0, 99_999)),
      date: typeof item.date === 'string' ? item.date.slice(0, 32) : '',
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const achRaw = Array.isArray(data.achievements) ? data.achievements : [];
  const achievements = achRaw.filter(
    (id): id is string => typeof id === 'string' && ACHIEVEMENT_IDS.includes(id)
  );

  const statsRaw = (data.stats ?? {}) as Record<string, unknown>;
  const stats: Stats = {
    totalCarsPassed: Math.round(num(statsRaw.totalCarsPassed, 0, 0, 99_999_999)),
    totalRuns: Math.round(num(statsRaw.totalRuns, 0, 0, 99_999)),
    bestSpeedKmh: Math.round(num(statsRaw.bestSpeedKmh, 0, 0, 255)),
  };

  return { version: 1, settings, progress, records, achievements, stats };
}

function snapshot(state: PersistedData): string {
  return JSON.stringify({
    version: 1,
    settings: state.settings,
    progress: state.progress,
    records: state.records,
    achievements: state.achievements,
    stats: state.stats,
  });
}

export interface GameStore extends PersistedData {
  status: GameStatus;
  mode: GameMode;
  day: number;
  menuScreen: MenuScreen;
  lastResult: DayResult | null;
  eligible: boolean;
  hydrated: boolean;
  toast: string | null;
  hydrate: () => void;
  finishLoading: () => void;
  syncFromEngine: () => void;
  startCampaign: () => void;
  startEndless: () => void;
  startPractice: (day: number) => void;
  nextDay: () => void;
  retryDay: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  quitToMenu: () => void;
  setMenuScreen: (screen: MenuScreen) => void;
  setLanguage: (language: 'pt' | 'en') => void;
  setMuted: (muted: boolean) => void;
  setVolume: (volume: number) => void;
  setHaptics: (enabled: boolean) => void;
  setQuality: (quality: GraphicsQuality) => void;
  setControlScheme: (scheme: ControlScheme) => void;
  setKeyScheme: (scheme: KeyScheme) => void;
  setSpeedMode: (mode: SpeedMode) => void;
  markTutorialSeen: () => void;
  resetProgress: () => void;
  clearToast: () => void;
}

export const useGameStore = create<GameStore>()((set, get) => {
  const persist = () => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, snapshot(get()));
    } catch {
      // private mode / quota: play without persistence
    }
  };

  const unlock = (ids: string[]): { achievements: string[]; toast: string | null } => {
    const existing = new Set(get().achievements);
    let toast: string | null = null;
    for (const id of ids) {
      if (existing.has(id) || !ACHIEVEMENT_IDS.includes(id)) continue;
      existing.add(id);
      if (!toast) toast = id;
    }
    return { achievements: Array.from(existing), toast };
  };

  const addRecord = (entry: RecordEntry): RecordEntry[] =>
    [...get().records, entry].sort((a, b) => b.score - a.score).slice(0, 5);

  const handleDayClear = () => {
    const result = engine.readResult();
    const eligible = get().eligible && engine.mode !== 'practice';
    const ids: string[] = [];
    if (eligible) {
      if (result.carsPassed >= 1) ids.push('first_pass');
      if (result.carsPassed >= 100) ids.push('half_century');
      if (result.day === 1) ids.push('day_one');
      if (result.clean) ids.push('clean_run');
      if (engine.topSpeed >= 250) ids.push('speed_demon');
    }
    const unlocked = unlock(ids);
    const progress: Progress = eligible
      ? {
          ...get().progress,
          highestDayUnlocked:
            engine.mode === 'campaign'
              ? Math.max(get().progress.highestDayUnlocked, Math.min(5, result.day + 1))
              : get().progress.highestDayUnlocked,
        }
      : get().progress;
    const stats: Stats = eligible
      ? {
          totalCarsPassed: get().stats.totalCarsPassed + result.carsPassed,
          totalRuns: get().stats.totalRuns,
          bestSpeedKmh: Math.max(get().stats.bestSpeedKmh, Math.round(engine.topSpeed)),
        }
      : get().stats;

    set({
      status: 'day_clear',
      day: engine.day,
      mode: engine.mode,
      lastResult: result,
      achievements: unlocked.achievements,
      toast: unlocked.toast,
      progress,
      stats,
    });
    if (eligible) persist();
    sound.playDayClear();
  };

  const handleGameOver = () => {
    const result = engine.readResult();
    const eligible = get().eligible && engine.mode !== 'practice';
    const ids: string[] = [];
    if (eligible && engine.topSpeed >= 250) ids.push('speed_demon');
    const unlocked = unlock(ids);
    const records = eligible
      ? addRecord({
          score: result.score,
          day: result.day,
          cars: result.carsPassed,
          date: new Date().toISOString().slice(0, 10),
        })
      : get().records;
    const stats: Stats = eligible
      ? {
          totalCarsPassed: get().stats.totalCarsPassed + result.carsPassed,
          totalRuns: get().stats.totalRuns,
          bestSpeedKmh: Math.max(get().stats.bestSpeedKmh, Math.round(engine.topSpeed)),
        }
      : get().stats;

    set({
      status: 'game_over',
      day: engine.day,
      mode: engine.mode,
      lastResult: result,
      achievements: unlocked.achievements,
      toast: unlocked.toast,
      records,
      stats,
    });
    if (eligible) persist();
  };

  const handleTrophy = () => {
    const result = engine.readResult();
    const eligible = get().eligible && engine.mode !== 'practice';
    const ids: string[] = ['roadbuster', 'first_pass', 'day_one'];
    if (engine.topSpeed >= 250) ids.push('speed_demon');
    const unlocked = unlock(ids);
    const progress: Progress = eligible
      ? {
          highestDayUnlocked: 5,
          endlessUnlocked: true,
          trophyEarned: true,
          tutorialSeen: get().progress.tutorialSeen,
        }
      : get().progress;
    const records = eligible
      ? addRecord({
          score: result.score,
          day: result.day,
          cars: result.carsPassed,
          date: new Date().toISOString().slice(0, 10),
        })
      : get().records;
    const stats: Stats = eligible
      ? {
          totalCarsPassed: get().stats.totalCarsPassed + result.carsPassed,
          totalRuns: get().stats.totalRuns,
          bestSpeedKmh: Math.max(get().stats.bestSpeedKmh, Math.round(engine.topSpeed)),
        }
      : get().stats;

    set({
      status: 'trophy',
      day: engine.day,
      mode: engine.mode,
      lastResult: result,
      achievements: unlocked.achievements,
      toast: unlocked.toast,
      progress,
      records,
      stats,
    });
    if (eligible) persist();
    sound.playTrophy();
  };

  return {
    ...DEFAULT_DATA,
    status: 'loading',
    mode: 'campaign',
    day: 1,
    menuScreen: 'title',
    lastResult: null,
    eligible: false,
    hydrated: false,
    toast: null,

    hydrate: () => {
      if (typeof window === 'undefined') return;
      let data: PersistedData = { ...DEFAULT_DATA };
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) data = sanitize(JSON.parse(raw));
        else if (window.matchMedia('(pointer: coarse)').matches) {
          data = { ...data, settings: { ...data.settings, graphicsQuality: 'low' } };
        }
      } catch {
        data = { ...DEFAULT_DATA };
      }
      sound.setVolume(data.settings.volume);
      sound.setMuted(data.settings.isMuted);
      set({ ...data, hydrated: true });
      document.documentElement.lang = data.settings.language === 'en' ? 'en' : 'pt-BR';
    },

    finishLoading: () => set({ status: 'title' }),

    syncFromEngine: () => {
      const engineStatus = engine.status;
      const status = get().status;
      if (engineStatus === status) {
        if (status === 'playing' && get().day !== engine.day) set({ day: engine.day });
        if (status !== 'title' && status !== 'loading' && get().mode !== engine.mode) {
          set({ mode: engine.mode });
        }
        return;
      }
      if (engineStatus === 'day_clear') {
        handleDayClear();
        return;
      }
      if (engineStatus === 'game_over') {
        handleGameOver();
        return;
      }
      if (engineStatus === 'trophy') {
        handleTrophy();
        return;
      }
      set({ status: engineStatus, day: engine.day, mode: engine.mode });
    },

    startCampaign: () => {
      sound.init();
      const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
      engine.start({ mode: 'campaign', day: 1, seed });
      set({
        mode: 'campaign',
        day: 1,
        status: 'countdown',
        lastResult: null,
        eligible: true,
        menuScreen: 'title',
      });
      persist();
    },

    startEndless: () => {
      if (!get().progress.endlessUnlocked) return;
      sound.init();
      const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
      engine.start({ mode: 'endless', day: 5, seed });
      set({
        mode: 'endless',
        day: 5,
        status: 'countdown',
        lastResult: null,
        eligible: true,
        menuScreen: 'title',
      });
    },

    startPractice: (day: number) => {
      sound.init();
      const clamped = Math.min(5, Math.max(1, Math.round(day)));
      const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
      engine.start({ mode: 'practice', day: clamped, seed });
      set({
        mode: 'practice',
        day: clamped,
        status: 'countdown',
        lastResult: null,
        eligible: false,
        menuScreen: 'title',
      });
    },

    nextDay: () => {
      engine.nextDay();
      set({
        status: 'countdown',
        day: engine.day,
        lastResult: null,
      });
    },

    retryDay: () => {
      engine.retryDay();
      set({ status: 'countdown', day: engine.day, lastResult: null });
    },

    pauseGame: () => {
      engine.pause();
      if (engine.status === 'paused') set({ status: 'paused' });
    },

    resumeGame: () => {
      engine.resume();
      set({ status: engine.status === 'playing' ? 'playing' : get().status, menuScreen: 'title' });
    },

    quitToMenu: () => {
      stopEngine();
      engine.showcase(1);
      set({
        status: 'title',
        lastResult: null,
        eligible: false,
        menuScreen: 'title',
      });
    },

    setMenuScreen: (screen: MenuScreen) => set({ menuScreen: screen }),

    setLanguage: (language) => {
      set({ settings: { ...get().settings, language } });
      if (typeof document !== 'undefined') {
        document.documentElement.lang = language === 'en' ? 'en' : 'pt-BR';
      }
      persist();
    },

    setMuted: (isMuted) => {
      sound.setMuted(isMuted);
      set({ settings: { ...get().settings, isMuted } });
      persist();
    },

    setVolume: (volume) => {
      const clamped = Math.max(0, Math.min(1, volume));
      sound.setVolume(clamped);
      set({ settings: { ...get().settings, volume: clamped } });
      persist();
    },

    setHaptics: (hapticsEnabled) => {
      set({ settings: { ...get().settings, hapticsEnabled } });
      persist();
    },

    setQuality: (graphicsQuality) => {
      set({ settings: { ...get().settings, graphicsQuality } });
      persist();
    },

    setControlScheme: (controlScheme) => {
      set({ settings: { ...get().settings, controlScheme, controlSchemeV2: true } });
      persist();
    },

    setKeyScheme: (keyScheme) => {
      set({ settings: { ...get().settings, keyScheme } });
      persist();
    },

    setSpeedMode: (speedMode) => {
      set({ settings: { ...get().settings, speedMode } });
      persist();
    },

    markTutorialSeen: () => {
      set({ progress: { ...get().progress, tutorialSeen: true } });
      persist();
    },

    resetProgress: () => {
      set({
        progress: { ...DEFAULT_PROGRESS },
        records: [],
        achievements: [],
        stats: { ...DEFAULT_STATS },
        toast: null,
      });
      persist();
    },

    clearToast: () => set({ toast: null }),
  };
});
