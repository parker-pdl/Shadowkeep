import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as storage from './storage.js';
import * as api from './api.js';
import { DIFFICULTY_PRESETS } from './defaults.js';

const GameDataContext = createContext(null);

export function GameDataProvider({ children }) {
  // Initialized synchronously from localStorage so Home can paint with
  // real data on the very first frame — no network wait.
  const [difficultyConfig, setDifficultyConfig] = useState(storage.loadDifficultyConfig);
  const [settings, setSettings] = useState(storage.loadSettings);
  const [stats, setStats] = useState(storage.loadStats);
  const [backendOnline, setBackendOnline] = useState(true);

  // Reconcile with the backend JSON feeds in the background. If this fails
  // (offline, backend not running) the localStorage-seeded state above
  // remains authoritative and the app keeps working.
  useEffect(() => {
    (async () => {
      try {
        const [remoteDifficulty, remoteSettings, remoteStats] = await Promise.all([
          api.fetchDifficultyConfig(),
          api.fetchSettings(),
          api.fetchStats(),
        ]);
        setDifficultyConfig(remoteDifficulty);
        setSettings(remoteSettings);
        setStats(remoteStats);
        storage.saveDifficultyConfig(remoteDifficulty);
        storage.saveSettings(remoteSettings);
        storage.saveStats(remoteStats);
        setBackendOnline(true);
      } catch {
        setBackendOnline(false);
      }
    })();
  }, []);

  const updateDifficulty = useCallback(async (tierName, overrides = {}) => {
    const preset = DIFFICULTY_PRESETS[tierName];
    if (!preset) throw new Error(`Unknown difficulty tier: ${tierName}`);
    const next = {
      difficulty: preset.difficulty,
      enemyAggression: preset.enemyAggression,
      puzzleComplexity: preset.puzzleComplexity,
      staminaRate: preset.staminaRate,
      permadeath: preset.permadeathLocked ? false : !!overrides.permadeath,
    };
    setDifficultyConfig(next);
    storage.saveDifficultyConfig(next); // instant, persistent
    try {
      await api.saveDifficultyConfig(next); // JSON feed source of truth
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
    return next;
  }, []);

  const updateSettings = useCallback(async (next) => {
    setSettings(next);
    storage.saveSettings(next);
    try {
      await api.saveSettings(next);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  }, []);

  const recordRunResult = useCallback(async (entry) => {
    try {
      const updated = await api.recordRunResult(entry);
      setStats(updated);
      storage.saveStats(updated);
      setBackendOnline(true);
      return updated;
    } catch {
      // Backend unreachable — apply the same derivation locally so stats
      // still update from the JSON feed cached in localStorage.
      setBackendOnline(false);
      setStats((prev) => {
        const next = {
          ...prev,
          timeSurvived: {
            totalSeconds: prev.timeSurvived.totalSeconds + entry.durationSeconds,
            bestRunSeconds: Math.max(prev.timeSurvived.bestRunSeconds, entry.durationSeconds),
          },
          difficultyHistory: [
            ...prev.difficultyHistory,
            { ...entry, date: new Date().toISOString() },
          ].slice(-200),
        };
        storage.saveStats(next);
        return next;
      });
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({
      difficultyConfig,
      settings,
      stats,
      backendOnline,
      updateDifficulty,
      updateSettings,
      recordRunResult,
    }),
    [difficultyConfig, settings, stats, backendOnline, updateDifficulty, updateSettings, recordRunResult]
  );

  return <GameDataContext.Provider value={value}>{children}</GameDataContext.Provider>;
}

export function useGameData() {
  const ctx = useContext(GameDataContext);
  if (!ctx) throw new Error('useGameData must be used within GameDataProvider');
  return ctx;
}
