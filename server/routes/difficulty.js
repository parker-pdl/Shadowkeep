import { Router } from 'express';
import { readJSON, writeJSON } from '../utils/fileStore.js';

const router = Router();

const VALID_TIERS = ['EZZ', 'Medium', 'Devilishly Difficult'];
const VALID_PUZZLE = ['simple', 'standard', 'advanced'];

function validateDifficultyPayload(body) {
  if (!VALID_TIERS.includes(body.difficulty)) return 'difficulty must be one of EZZ, Medium, Devilishly Difficult';
  if (typeof body.enemyAggression !== 'number' || body.enemyAggression < 0 || body.enemyAggression > 1) {
    return 'enemyAggression must be a number between 0 and 1';
  }
  if (!VALID_PUZZLE.includes(body.puzzleComplexity)) return 'puzzleComplexity must be simple, standard, or advanced';
  if (typeof body.staminaRate !== 'number' || body.staminaRate <= 0) return 'staminaRate must be a positive number';
  if (typeof body.permadeath !== 'boolean') return 'permadeath must be a boolean';
  if (body.permadeath && body.difficulty !== 'Devilishly Difficult') {
    return 'permadeath can only be enabled on Devilishly Difficult';
  }
  return null;
}

// GET /api/difficulty/presets — the three fixed tier definitions (JSON feed
// the Difficulty Selection module reads to render EZZ / Medium / Devilishly
// Difficult cards).
router.get('/presets', async (_req, res) => {
  try {
    const presets = await readJSON('difficultyPresets.json');
    res.json(presets);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load difficulty presets', detail: err.message });
  }
});

// GET /api/difficulty — the currently active selection.
router.get('/', async (_req, res) => {
  try {
    const config = await readJSON('difficultyConfig.json');
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load difficulty config', detail: err.message });
  }
});

// POST /api/difficulty — persist a new selection. The client also mirrors
// this to localStorage for instant, offline-safe reads by the 3D engine;
// this endpoint is the JSON-feed source of truth.
router.post('/', async (req, res) => {
  const error = validateDifficultyPayload(req.body || {});
  if (error) return res.status(400).json({ error });
  try {
    const saved = await writeJSON('difficultyConfig.json', req.body);
    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save difficulty config', detail: err.message });
  }
});

export default router;
