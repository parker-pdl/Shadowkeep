import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameEngine } from '../engine/GameEngine.js';
import TouchJoystick from '../components/TouchJoystick.jsx';
import { useGameData } from '../state/GameDataContext.jsx';

const PILLAR_NAMES = ['Red', 'Green', 'Blue', 'Amber'];

function isTouchDevice() {
  return typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
}

// /game — the main 3D engine scene, launched from the Home screen's Start
// Game button. Builds a GameEngine instance scoped to the currently
// selected difficulty + settings, renders a HUD overlay, and records the
// run result to the stats JSON feed on completion.
export default function Game() {
  const navigate = useNavigate();
  const { difficultyConfig, settings, recordRunResult } = useGameData();
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const endedRef = useRef(false);

  const [hud, setHud] = useState({ stamina: 100, staminaMax: 100, elapsed: 0, puzzleProgress: 0, puzzleTotal: 3, puzzleHintIndex: 0, enemyDistance: null });
  const [result, setResult] = useState(null); // { outcome, durationSeconds }
  const touch = isTouchDevice();

  useEffect(() => {
    const engine = new GameEngine(containerRef.current, {
      difficultyConfig,
      settings,
      callbacks: {
        onHud: setHud,
        onGameOver: async (outcome, durationSeconds) => {
          if (endedRef.current) return;
          endedRef.current = true;
          setResult({ outcome, durationSeconds });
          await recordRunResult({
            difficulty: difficultyConfig.difficulty,
            durationSeconds,
            outcome,
            permadeath: difficultyConfig.permadeath,
          });
        },
      },
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exitToHome = async () => {
    if (!endedRef.current && engineRef.current) {
      endedRef.current = true;
      engineRef.current.endRunManually();
    }
    navigate('/home');
  };

  const staminaPct = Math.round((hud.stamina / hud.staminaMax) * 100);
  const dangerClose = hud.enemyDistance !== null && hud.enemyDistance < 4;

  return (
    <div className="game-screen">
      <div ref={containerRef} className="game-canvas" />

      <div className="hud">
        <div className="hud__top">
          <span className="hud__badge">{difficultyConfig.difficulty}{difficultyConfig.permadeath ? ' · Permadeath' : ''}</span>
          <span className="hud__timer">{Math.floor(hud.elapsed / 60)}:{String(Math.floor(hud.elapsed % 60)).padStart(2, '0')}</span>
          <button type="button" className="hud__exit" onClick={exitToHome}>Exit</button>
        </div>

        <div className="hud__stamina">
          <span>Stamina</span>
          <div className="hud__stamina-bar">
            <div className={'hud__stamina-fill' + (staminaPct < 20 ? ' hud__stamina-fill--low' : '')} style={{ width: `${staminaPct}%` }} />
          </div>
        </div>

        <div className="hud__puzzle">
          Puzzle: {hud.puzzleProgress} / {hud.puzzleTotal} pillars
          {hud.puzzleHintIndex >= 0 && <span className="hud__hint"> · Next: {PILLAR_NAMES[hud.puzzleHintIndex]}</span>}
        </div>

        {dangerClose && <div className="hud__danger">⚠ Something is close</div>}
      </div>

      {touch && (
        <>
          <TouchJoystick
            onMove={(x, y) => engineRef.current?.setJoystick(x, y)}
            onSprintStart={() => engineRef.current?.setSprint(true)}
            onSprintEnd={() => engineRef.current?.setSprint(false)}
          />
          <button type="button" className="interact-btn" onPointerDown={() => engineRef.current?.requestInteract()}>
            Interact
          </button>
        </>
      )}

      {!touch && (
        <div className="hud__controls-hint">WASD move · Shift sprint · E interact</div>
      )}

      {result && (
        <div className="game-over-overlay">
          <h2>{result.outcome === 'solved' ? 'Keep Escaped' : result.outcome === 'died' ? 'You Fell' : 'Run Ended'}</h2>
          <p>Survived {Math.round(result.durationSeconds)} seconds on {difficultyConfig.difficulty}.</p>
          <button type="button" className="primary-btn" onClick={() => navigate('/home')}>Return to Home</button>
          <button type="button" className="ghost-btn" onClick={() => navigate('/stats')}>View Stats</button>
        </div>
      )}
    </div>
  );
}
