import { Router } from 'express';
import { readJSON, writeJSON } from '../utils/fileStore.js';

const router = Router();

// GET /api/stats — level progress, achievements, time survived, difficulty
// history. The single JSON file the Player Stats page reads from and
// writes to.
router.get('/', async (_req, res) => {
  try {
    res.json(await readJSON('stats.json'));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load stats', detail: err.message });
  }
});

// POST /api/stats — full overwrite (used by the Stats page's "reset
// progress" action).
router.post('/', async (req, res) => {
  try {
    res.json(await writeJSON('stats.json', req.body));
  } catch (err) {
    res.status(500).json({ error: 'Failed to save stats', detail: err.message });
  }
});

// POST /api/stats/history — called by the 3D engine when a run ends
// (death, permadeath wipe, or puzzle clear). Appends a difficulty-history
// entry and derives level/achievement/time-survived updates server-side so
// every client that writes to this JSON feed stays consistent.
router.post('/history', async (req, res) => {
  const { difficulty, durationSeconds, outcome, permadeath } = req.body || {};
  if (typeof difficulty !== 'string' || typeof durationSeconds !== 'number' || typeof outcome !== 'string') {
    return res.status(400).json({ error: 'difficulty (string), durationSeconds (number), outcome (string) are required' });
  }

  try {
    const stats = await readJSON('stats.json');

    stats.difficultyHistory.push({
      difficulty,
      outcome, // "survived" | "died" | "solved"
      durationSeconds,
      permadeath: !!permadeath,
      date: new Date().toISOString(),
    });
    // Cap history length so the JSON feed doesn't grow unbounded.
    if (stats.difficultyHistory.length > 200) {
      stats.difficultyHistory = stats.difficultyHistory.slice(-200);
    }

    stats.timeSurvived.totalSeconds += durationSeconds;
    stats.timeSurvived.bestRunSeconds = Math.max(stats.timeSurvived.bestRunSeconds, durationSeconds);

    const xpGain = outcome === 'solved' ? 50 : outcome === 'survived' ? 25 : 10;
    stats.level.xp += xpGain;
    while (stats.level.xp >= stats.level.xpToNext) {
      stats.level.xp -= stats.level.xpToNext;
      stats.level.current += 1;
      stats.level.xpToNext = Math.round(stats.level.xpToNext * 1.25);
    }

    const unlock = (id) => {
      const a = stats.achievements.find((x) => x.id === id);
      if (a && !a.unlocked) {
        a.unlocked = true;
        a.unlockedAt = new Date().toISOString();
      }
    };
    unlock('first_descent');
    if (outcome === 'solved') unlock('puzzle_solver');
    if (durationSeconds >= 300) unlock('survivor');
    if (outcome !== 'died') {
      if (difficulty === 'EZZ') unlock('ezz_clear');
      if (difficulty === 'Medium') unlock('medium_clear');
      if (difficulty === 'Devilishly Difficult') unlock('devilish_clear');
    }
    if (permadeath && outcome !== 'died') unlock('permadeath_run');

    const saved = await writeJSON('stats.json', stats);
    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update stats', detail: err.message });
  }
});

export default router;
