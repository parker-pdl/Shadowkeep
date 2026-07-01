// localStorage persistence layer. This is what makes difficulty/settings
// survive reloads instantly with zero network round-trip — required for
// "load instantly with pre-cached assets" and "store the selection in
// localStorage for persistent gameplay".
import { DEFAULT_DIFFICULTY_CONFIG, DEFAULT_SETTINGS, DEFAULT_STATS } from './defaults.js';

const KEYS = {
  difficulty: 'shadowkeep:difficultyConfig',
  settings: 'shadowkeep:settings',
  stats: 'shadowkeep:stats',
};

function safeGet(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function safeSet(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage can throw in private-browsing/quota-exceeded scenarios —
    // the app still works, it just won't persist between sessions.
  }
}

export const loadDifficultyConfig = () => safeGet(KEYS.difficulty, DEFAULT_DIFFICULTY_CONFIG);
export const saveDifficultyConfig = (config) => safeSet(KEYS.difficulty, config);

export const loadSettings = () => safeGet(KEYS.settings, DEFAULT_SETTINGS);
export const saveSettings = (settings) => safeSet(KEYS.settings, settings);

export const loadStats = () => safeGet(KEYS.stats, DEFAULT_STATS);
export const saveStats = (stats) => safeSet(KEYS.stats, stats);
