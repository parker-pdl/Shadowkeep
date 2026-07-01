// Shared default shapes for the three JSON config objects. Mirrors
// server/data/*.json exactly so client and backend never drift apart.

export const DIFFICULTY_PRESETS = {
  EZZ: {
    difficulty: 'EZZ',
    label: 'EZZ',
    tagline: 'Minimal aggression. Simplified puzzles. Take your time.',
    enemyAggression: 0.15,
    puzzleComplexity: 'simple',
    staminaRate: 0.5,
    permadeath: false,
    permadeathLocked: true,
  },
  Medium: {
    difficulty: 'Medium',
    label: 'Medium',
    tagline: 'Balanced enemy AI. Standard puzzles. Normal stamina decay.',
    enemyAggression: 0.5,
    puzzleComplexity: 'standard',
    staminaRate: 1.0,
    permadeath: false,
    permadeathLocked: true,
  },
  'Devilishly Difficult': {
    difficulty: 'Devilishly Difficult',
    label: 'Devilishly Difficult',
    tagline: 'Maximum aggression. Advanced puzzle logic. Accelerated stamina drain.',
    enemyAggression: 1.0,
    puzzleComplexity: 'advanced',
    staminaRate: 1.8,
    permadeath: true,
    permadeathLocked: false,
  },
};

export const DEFAULT_DIFFICULTY_CONFIG = {
  difficulty: 'Medium',
  enemyAggression: 0.5,
  puzzleComplexity: 'standard',
  staminaRate: 1.0,
  permadeath: false,
};

export const DEFAULT_SETTINGS = {
  graphics: 'Medium',
  sound: { sfx: 80, ambient: 60, dialogue: 100 },
  controls: { sensitivity: 50, invertY: false },
  hd3d: false,
};

export const DEFAULT_STATS = {
  level: { current: 1, xp: 0, xpToNext: 100 },
  achievements: [
    { id: 'first_descent', name: 'First Descent', description: 'Start your first run into the Keep.', unlocked: false, unlockedAt: null },
    { id: 'puzzle_solver', name: 'Puzzle Solver', description: 'Solve a Keep puzzle.', unlocked: false, unlockedAt: null },
    { id: 'survivor', name: 'Survivor', description: 'Survive 5 minutes in a single run.', unlocked: false, unlockedAt: null },
    { id: 'ezz_clear', name: 'Warm-Up', description: 'Clear a run on EZZ difficulty.', unlocked: false, unlockedAt: null },
    { id: 'medium_clear', name: 'Balanced', description: 'Clear a run on Medium difficulty.', unlocked: false, unlockedAt: null },
    { id: 'devilish_clear', name: "Devil's Due", description: 'Clear a run on Devilishly Difficult.', unlocked: false, unlockedAt: null },
    { id: 'permadeath_run', name: 'No Mercy', description: 'Complete a run with permadeath enabled.', unlocked: false, unlockedAt: null },
  ],
  timeSurvived: { totalSeconds: 0, bestRunSeconds: 0 },
  difficultyHistory: [],
};
