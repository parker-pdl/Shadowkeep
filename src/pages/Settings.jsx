import { useState } from 'react';
import { useGameData } from '../state/GameDataContext.jsx';

const GRAPHICS_LEVELS = ['Low', 'Medium', 'High', 'Ultra'];

// /settings — graphics quality, SFX/ambient/dialogue volume, control
// sensitivity, and High-Density 3D Mode. Persists as JSON:
// { graphics, sound: { sfx, ambient, dialogue }, controls: { sensitivity }, hd3d }
export default function Settings() {
  const { settings, updateSettings } = useGameData();
  const [draft, setDraft] = useState(settings);
  const [status, setStatus] = useState('idle'); // idle | saving | saved

  const patch = (partial) => setDraft((prev) => ({ ...prev, ...partial }));
  const patchSound = (key, value) => setDraft((prev) => ({ ...prev, sound: { ...prev.sound, [key]: value } }));
  const patchControls = (key, value) => setDraft((prev) => ({ ...prev, controls: { ...prev.controls, [key]: value } }));

  const save = async () => {
    setStatus('saving');
    await updateSettings(draft);
    setStatus('saved');
    setTimeout(() => setStatus('idle'), 1500);
  };

  return (
    <article className="static-page settings-page">
      <h1>Settings</h1>

      <section>
        <h2>Graphics quality</h2>
        <div className="segmented" role="radiogroup" aria-label="Graphics quality">
          {GRAPHICS_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={draft.graphics === level}
              className={'segmented__option' + (draft.graphics === level ? ' segmented__option--active' : '')}
              onClick={() => patch({ graphics: level })}
            >
              {level}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>Sound</h2>
        <SliderRow label="SFX volume" value={draft.sound.sfx} onChange={(v) => patchSound('sfx', v)} />
        <SliderRow label="Ambient volume" value={draft.sound.ambient} onChange={(v) => patchSound('ambient', v)} />
        <SliderRow label="Dialogue volume" value={draft.sound.dialogue} onChange={(v) => patchSound('dialogue', v)} />
      </section>

      <section>
        <h2>Controls</h2>
        <SliderRow
          label="Control sensitivity"
          value={draft.controls.sensitivity}
          onChange={(v) => patchControls('sensitivity', v)}
        />
        <label className="toggle-row">
          <span>Invert look Y-axis</span>
          <input
            type="checkbox"
            checked={!!draft.controls.invertY}
            onChange={(e) => patchControls('invertY', e.target.checked)}
          />
        </label>
      </section>

      <section>
        <h2>Display</h2>
        <label className="toggle-row">
          <span>High-Density 3D Mode</span>
          <input type="checkbox" checked={draft.hd3d} onChange={(e) => patch({ hd3d: e.target.checked })} />
        </label>
        <p className="field-hint">
          Renders at native device pixel ratio for sharper visuals. Uses more battery/GPU — leave off
          on older phones.
        </p>
      </section>

      <button type="button" className="primary-btn" onClick={save} disabled={status === 'saving'}>
        {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved ✓' : 'Save settings'}
      </button>
    </article>
  );
}

function SliderRow({ label, value, onChange }) {
  return (
    <label className="slider-row">
      <span>{label}</span>
      <input type="range" min="0" max="100" value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{value}</output>
    </label>
  );
}
