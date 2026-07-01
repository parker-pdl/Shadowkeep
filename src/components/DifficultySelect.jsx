import { useState } from 'react';
import { DIFFICULTY_PRESETS } from '../state/defaults.js';
import { useGameData } from '../state/GameDataContext.jsx';

const TIERS = ['EZZ', 'Medium', 'Devilishly Difficult'];

// The Difficulty Selection module. Selecting a tier writes the
// {difficulty, enemyAggression, puzzleComplexity, staminaRate, permadeath}
// JSON object to localStorage (instant) and to the backend JSON feed.
export default function DifficultySelect() {
  const { difficultyConfig, updateDifficulty } = useGameData();
  const [pendingPermadeath, setPendingPermadeath] = useState(difficultyConfig.permadeath);
  const [saving, setSaving] = useState(null);

  const select = async (tierName) => {
    setSaving(tierName);
    const permadeath = tierName === 'Devilishly Difficult' ? pendingPermadeath : false;
    await updateDifficulty(tierName, { permadeath });
    setSaving(null);
  };

  return (
    <section className="difficulty-select" aria-label="Difficulty Selection">
      <h2 className="section-title">Difficulty Selection</h2>
      <div className="difficulty-select__grid">
        {TIERS.map((tierName) => {
          const preset = DIFFICULTY_PRESETS[tierName];
          const active = difficultyConfig.difficulty === tierName;
          return (
            <button
              key={tierName}
              type="button"
              className={'difficulty-card' + (active ? ' difficulty-card--active' : '') + (tierName === 'Devilishly Difficult' ? ' difficulty-card--devilish' : '')}
              onClick={() => select(tierName)}
              aria-pressed={active}
              disabled={saving !== null}
            >
              <span className="difficulty-card__label">{preset.label}</span>
              <span className="difficulty-card__tagline">{preset.tagline}</span>
              <dl className="difficulty-card__meta">
                <div><dt>Enemy aggression</dt><dd>{Math.round(preset.enemyAggression * 100)}%</dd></div>
                <div><dt>Puzzle complexity</dt><dd>{preset.puzzleComplexity}</dd></div>
                <div><dt>Stamina drain</dt><dd>{preset.staminaRate}x</dd></div>
              </dl>

              {tierName === 'Devilishly Difficult' && (
                <label
                  className="permadeath-toggle"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={active ? difficultyConfig.permadeath : pendingPermadeath}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setPendingPermadeath(checked);
                      if (active) select(tierName);
                    }}
                  />
                  Permadeath
                </label>
              )}

              {active && <span className="difficulty-card__badge">Selected</span>}
              {saving === tierName && <span className="difficulty-card__badge difficulty-card__badge--saving">Saving…</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
