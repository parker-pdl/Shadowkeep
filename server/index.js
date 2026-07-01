// ShadowKeep backend — plain Express on Node.js.
// Serves the three JSON-feed APIs (difficulty config, settings, stats) the
// frontend and the 3D engine read/write, plus the built client in
// production. No service worker, no PWA framework — just static files
// with standard HTTP cache headers.
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import difficultyRoutes from './routes/difficulty.js';
import settingsRoutes from './routes/settings.js';
import statsRoutes from './routes/stats.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;
const isProd = process.env.NODE_ENV === 'production';

app.use(cors());
app.use(express.json({ limit: '256kb' }));

app.use('/api/difficulty', difficultyRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/stats', statsRoutes);

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

if (isProd) {
  const distDir = path.join(__dirname, '..', 'dist');
  // Standard browser caching for built assets (hashed filenames -> safe to
  // cache aggressively); no service worker involved anywhere.
  app.use(
    express.static(distDir, {
      maxAge: '1y',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('manifest.json')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );
  // SPA fallback so /about, /settings, /stats, /help, /game refresh correctly.
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`ShadowKeep API listening on http://localhost:${PORT} (${isProd ? 'production' : 'development'})`);
});
