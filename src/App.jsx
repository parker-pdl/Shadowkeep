import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import TopNav from './components/TopNav.jsx';
import BottomMenu from './components/BottomMenu.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Settings from './pages/Settings.jsx';
import Stats from './pages/Stats.jsx';
import Help from './pages/Help.jsx';

// The 3D engine (Three.js) is the heaviest part of the bundle. Lazy-loading
// it keeps /home, /about, /settings, /stats, /help instant — the engine
// chunk only downloads once the player actually presses Start.
const Game = lazy(() => import('./pages/Game.jsx'));

export default function App() {
  const location = useLocation();
  const isGameRoute = location.pathname === '/game';

  return (
    <div className="app-shell">
      {!isGameRoute && <TopNav />}
      <main className={isGameRoute ? 'app-main app-main--game' : 'app-main'}>
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/help" element={<Help />} />
          <Route
            path="/game"
            element={
              <Suspense fallback={<EngineLoading />}>
                <Game />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </main>
      {!isGameRoute && <BottomMenu />}
    </div>
  );
}

function EngineLoading() {
  return (
    <div className="engine-loading">
      <div className="engine-loading__mark" />
      <p>Spinning up the 3D engine…</p>
    </div>
  );
}
