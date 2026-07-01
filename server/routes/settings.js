import { Router } from 'express';
import { readJSON, writeJSON } from '../utils/fileStore.js';

const router = Router();

const VALID_GRAPHICS = ['Low', 'Medium', 'High', 'Ultra'];

function isVolume(n) {
  return typeof n === 'number' && n >= 0 && n <= 100;
}

function validateSettingsPayload(body) {
  if (!VALID_GRAPHICS.includes(body.graphics)) return 'graphics must be Low, Medium, High, or Ultra';
  if (!body.sound || !isVolume(body.sound.sfx) || !isVolume(body.sound.ambient) || !isVolume(body.sound.dialogue)) {
    return 'sound.sfx, sound.ambient, sound.dialogue must each be numbers 0-100';
  }
  if (!body.controls || typeof body.controls.sensitivity !== 'number' || body.controls.sensitivity < 0 || body.controls.sensitivity > 100) {
    return 'controls.sensitivity must be a number 0-100';
  }
  if (typeof body.hd3d !== 'boolean') return 'hd3d must be a boolean';
  return null;
}

// GET /api/settings — graphics/sound/controls/hd3d JSON feed.
router.get('/', async (_req, res) => {
  try {
    res.json(await readJSON('settings.json'));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load settings', detail: err.message });
  }
});

// POST /api/settings — persist updated settings.
router.post('/', async (req, res) => {
  const error = validateSettingsPayload(req.body || {});
  if (error) return res.status(400).json({ error });
  try {
    res.json(await writeJSON('settings.json', req.body));
  } catch (err) {
    res.status(500).json({ error: 'Failed to save settings', detail: err.message });
  }
});

export default router;
