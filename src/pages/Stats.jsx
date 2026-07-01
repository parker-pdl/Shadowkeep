import { useGameData } from '../state/GameDataContext.jsx';
import { DEFAULT_STATS } from '../state/defaults.js';
import { saveStats as saveStatsApi } from '../state/api.js';
import * as storage from '../state/storage.js';

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

// /stats — level progress, achievements, time survived, difficulty
// history. Reads from and writes to the stats JSON feed (server/data/
// stats.json), cached in localStorage for instant render.
export default function Stats() {
  const { stats, recordRunResult } = useGameData();
  const { level, achievements, timeSurvived, difficultyHistory } = stats;
  const xpPct = Math.min(100, Math.round((level.xp / level.xpToNext) * 100));

  const resetProgress = async () => {
    if (!window.confirm('Reset all player stats? This clears level progress, achievements, and history.')) return;
    storage.saveStats(DEFAULT_STATS);
    try {
      await saveStatsApi(DEFAULT_STATS);
    } catch {
      // best-effort — localStorage already reset, backend reconciles on next load
    }
    window.location.reload();
  };

  return (
    <article className="static-page stats-page">
      <h1>Player Stats</h1>

      <section>
        <h2>Level progress</h2>
        <div className="level-row">
          <span className="level-row__badge">Lv. {level.current}</span>
          <div className="level-row__bar">
            <div className="level-row__bar-fill" style={{ width: `${xpPct}%` }} />
          </div>
          <span className="level-row__xp">{level.xp} / {level.xpToNext} XP</span>
        </div>
      </section>

      <section>
        <h2>Time survived</h2>
        <div className="stat-tiles">
          <div className="stat-tile">
            <span className="stat-tile__value">{formatDuration(timeSurvived.totalSeconds)}</span>
            <span className="stat-tile__label">Total across all runs</span>
          </div>
          <div className="stat-tile">
            <span className="stat-tile__value">{formatDuration(timeSurvived.bestRunSeconds)}</span>
            <span className="stat-tile__label">Best single run</span>
          </div>
          <div className="stat-tile">
            <span className="stat-tile__value">{difficultyHistory.length}</span>
            <span className="stat-tile__label">Runs logged</span>
          </div>
        </div>
      </section>

      <section>
        <h2>Achievements</h2>
        <ul className="achievement-list">
          {achievements.map((a) => (
            <li key={a.id} className={'achievement' + (a.unlocked ? ' achievement--unlocked' : '')}>
              <span className="achievement__icon">{a.unlocked ? '🏆' : '🔒'}</span>
              <div>
                <p className="achievement__name">{a.name}</p>
                <p className="achievement__desc">{a.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Difficulty history</h2>
        {difficultyHistory.length === 0 ? (
          <p className="field-hint">No runs yet — start a game to begin building your history.</p>
        ) : (
          <table className="history-table">
            <thead>
              <tr><th>Difficulty</th><th>Outcome</th><th>Duration</th><th>Date</th></tr>
            </thead>
            <tbody>
              {[...difficultyHistory].reverse().slice(0, 25).map((run, i) => (
                <tr key={i}>
                  <td>{run.difficulty}{run.permadeath ? ' (permadeath)' : ''}</td>
                  <td className={`outcome outcome--${run.outcome}`}>{run.outcome}</td>
                  <td>{formatDuration(run.durationSeconds)}</td>
                  <td>{new Date(run.date).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <button type="button" className="ghost-btn" onClick={resetProgress}>
        Reset progress
      </button>
    </article>
  );
}
