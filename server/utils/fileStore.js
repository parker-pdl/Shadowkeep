// Tiny JSON-file persistence helper. Every game config feed (difficulty,
// settings, stats) is a flat JSON file on disk under server/data/ — this
// keeps reads/writes atomic-ish and centralizes error handling.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, '..', 'data');

export async function readJSON(filename) {
  const filePath = path.join(DATA_DIR, filename);
  const raw = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(raw);
}

export async function writeJSON(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  const payload = { ...data, updatedAt: new Date().toISOString() };
  // Write to a temp file then rename, so a crash mid-write never corrupts
  // the JSON feed the client/engine relies on.
  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), 'utf-8');
  await fs.rename(tmpPath, filePath);
  return payload;
}
