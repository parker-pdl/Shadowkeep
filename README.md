# ShadowKeep

A browser-based 3D adventure game: pick a difficulty, descend into the Keep,
outrun what's hunting you, and solve the pillar puzzle to escape. Built as a
fully responsive, installable-feeling web app — React + Three.js on the
frontend, Node.js/Express on the backend, no PWA service worker anywhere.

## Stack

- **Frontend:** React 18 + Vite, routed with `react-router-dom`
- **3D engine:** Three.js (WebGL), a hand-built scene with player movement,
  an aggression-scaled enemy, a complexity-scaled puzzle, and a stamina system
- **Backend:** Node.js + Express, serving three JSON-feed APIs
  (`/api/difficulty`, `/api/settings`, `/api/stats`) backed by flat JSON
  files in `server/data/`
- **Persistence:** localStorage for instant reads (especially the selected
  difficulty) + the backend JSON files as the source of truth

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Run it (frontend + backend together)

```bash
npm run dev
```

This starts the Vite dev server (http://localhost:5173) and the Express API
(http://localhost:4000) together, with API calls proxied through Vite. Open
http://localhost:5173/home.

### 3. Production build

```bash
npm run build
NODE_ENV=production npm start
```

`npm start` serves the built `dist/` folder and the API from a single
Express process on port 4000 (override with `PORT=xxxx`).

### Regenerating icons (optional)

The home-screen icons in `public/icons/` are rasterized from
`scripts/icon.svg`. If you change the SVG, regenerate with:

```bash
npm run icons
```

(requires `sharp`, which is in `devDependencies`)

## If something doesn't work

Since this couldn't be test-run before delivery, here's what to check first
if `npm run dev` errors out:

- **Port conflicts:** something else using 5173 or 4000 — change the port in
  `vite.config.js` / `server/index.js` (or set `PORT`).
- **Node version:** this targets Node 18+. Run `node -v` to confirm.
- **`npm install` warnings about peer deps:** `react-router-dom` v6 expects
  React 18 — already pinned correctly in `package.json`, but if you bump
  React versions later, bump `react-router-dom` to match.

If you hit an actual error message, paste it back and it can be fixed
directly — this is a normal, expected step given the constraint above, not
a sign anything is fundamentally wrong with the code.

## Project layout

```
index.html              app shell + install/meta tags
vite.config.js           Vite config (dev proxy → :4000, three.js code-split)
src/
  main.jsx                React entry point
  App.jsx                 layout: top nav + bottom menu + routes
  pages/                  Home, About, Settings, Stats, Help, Game
  components/              TopNav, BottomMenu, DifficultySelect, InstallPrompt, TouchJoystick
  engine/GameEngine.js     Three.js scene: player, enemy AI, puzzle, stamina
  state/                   GameDataContext, localStorage layer, API client, shared defaults
  styles/global.css        all styling, mobile-first
server/
  index.js                 Express app (dev: API only, prod: API + static dist)
  routes/                  difficulty.js, settings.js, stats.js
  data/                    difficultyConfig.json, difficultyPresets.json, settings.json, stats.json
  utils/fileStore.js       atomic JSON file read/write helper
public/
  manifest.json             home-screen metadata (no service worker)
  icons/                    generated app icons (all sizes)
```

## Routes

| Path | Page |
|---|---|
| `/home` | Home hub — Start Game, Difficulty Selection, quick links |
| `/about` | Static about page |
| `/settings` | Graphics / sound / controls / HD3D settings |
| `/stats` | Level, achievements, time survived, difficulty history |
| `/help` | FAQ, troubleshooting, install instructions, contact |
| `/game` | The 3D engine scene (lazy-loaded) |

## "Installing" ShadowKeep

There's no service worker and no `beforeinstallprompt` flow — by design.
The Help page (and a compact prompt on Home) shows manual "Add to Home
Screen" steps for iOS Safari, Android Chrome, and Windows Edge, and
`index.html` carries the standard mobile-web-app meta tags + manifest so the
resulting shortcut gets a proper icon, name, and standalone display mode.
