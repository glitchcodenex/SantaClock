import type { GameSettings, SaveData } from './types';

const STORAGE_KEY = 'santa_clock_raja_saab_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicEnabled: true,
  snowIntensity: 'medium',
  showTouchControls: 'auto',
};

export const DEFAULT_SAVE: SaveData = {
  unlockedLevel: 1,
  bestTimes: {},
  bestStars: {},
  settings: { ...DEFAULT_SETTINGS },
};

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, settings: { ...DEFAULT_SETTINGS } };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const unlocked =
      typeof parsed.unlockedLevel === 'number'
        ? Math.max(1, Math.min(3, Math.floor(parsed.unlockedLevel)))
        : 1;
    return {
      unlockedLevel: unlocked,
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? DEFAULT_SETTINGS.soundEnabled,
        musicEnabled: parsed.settings?.musicEnabled ?? DEFAULT_SETTINGS.musicEnabled,
        snowIntensity:
          parsed.settings?.snowIntensity === 'light' ||
          parsed.settings?.snowIntensity === 'medium' ||
          parsed.settings?.snowIntensity === 'heavy'
            ? parsed.settings.snowIntensity
            : DEFAULT_SETTINGS.snowIntensity,
        showTouchControls:
          parsed.settings?.showTouchControls === 'auto' ||
          parsed.settings?.showTouchControls === 'always' ||
          parsed.settings?.showTouchControls === 'hidden'
            ? parsed.settings.showTouchControls
            : DEFAULT_SETTINGS.showTouchControls,
      },
    };
  } catch {
    return { ...DEFAULT_SAVE, settings: { ...DEFAULT_SETTINGS } };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
