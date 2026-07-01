import { Link, useNavigate } from 'react-router-dom';
import DifficultySelect from '../components/DifficultySelect.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import { useGameData } from '../state/GameDataContext.jsx';

// The central hub: Start Game, Difficulty Selection, and links out to
// About / Settings / Player Stats / Help & Support. Renders entirely from
// localStorage-seeded state (see GameDataContext) so it's on screen the
// instant the JS bundle executes — no waiting on the backend.
export default function Home() {
  const navigate = useNavigate();
  const { difficultyConfig, stats, backendOnline } = useGameData();

  return (
    <div className="home">
      <section className="home__hero">
        <p className="home__eyebrow">{backendOnline ? 'JSON feeds synced' : 'Offline — using cached config'}</p>
        <h1>ShadowKeep</h1>
        <p className="home__subtitle">
          Descend into the Keep. Outrun what hunts you. Solve what blocks you.
        </p>
        <button type="button" className="start-game-btn" onClick={() => navigate('/game')}>
          ▶ Start Game
        </button>
        <p className="home__current-tier">
          Current difficulty: <strong>{difficultyConfig.difficulty}</strong>
          {difficultyConfig.permadeath && <span className="permadeath-pill">Permadeath ON</span>}
        </p>
      </section>

      <DifficultySelect />

      <section className="home__quick-links" aria-label="More">
        <h2 className="section-title">More</h2>
        <div className="home__quick-links-grid">
          <Link to="/about" className="quick-link-card">
            <span className="quick-link-card__icon">ℹ️</span>
            <span>About</span>
          </Link>
          <Link to="/settings" className="quick-link-card">
            <span className="quick-link-card__icon">⚙️</span>
            <span>Settings</span>
          </Link>
          <Link to="/stats" className="quick-link-card">
            <span className="quick-link-card__icon">📊</span>
            <span>Player Stats</span>
          </Link>
          <Link to="/help" className="quick-link-card">
            <span className="quick-link-card__icon">🆘</span>
            <span>Help &amp; Support</span>
          </Link>
        </div>
        <p className="home__stats-glance">
          Level {stats.level.current} · {stats.difficultyHistory.length} runs logged · best run{' '}
          {Math.round(stats.timeSurvived.bestRunSeconds)}s
        </p>
      </section>

      <section className="home__install">
        <InstallPrompt compact />
      </section>
    </div>
  );
}
