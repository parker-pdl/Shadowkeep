// Static informational page — /about. No data fetching, intentionally
// lightweight so it loads as fast as Home does.
export default function About() {
  return (
    <article className="static-page about-page">
      <h1>About ShadowKeep</h1>

      <section>
        <h2>Purpose</h2>
        <p>
          ShadowKeep is a browser-based 3D adventure: you descend into a procedurally-lit keep,
          evade a pursuing enemy, manage your stamina, and solve a sequence puzzle to escape. The
          game is built as a single responsive web app so it plays the same whether you&apos;re on a
          phone, tablet, or desktop — no app-store install required.
        </p>
      </section>

      <section>
        <h2>Technical rendering notes</h2>
        <ul>
          <li>3D scene rendered with <strong>Three.js</strong> over WebGL, mounted inside a React component and torn down cleanly on route change.</li>
          <li>Frontend built with <strong>React 18</strong> + <strong>Vite</strong>; routing via <strong>react-router-dom</strong> across /home, /about, /settings, /stats, /help, /game.</li>
          <li>Backend is a small <strong>Node.js</strong>/Express service exposing JSON-feed APIs for difficulty config, settings, and player stats — each backed by a flat JSON file on disk.</li>
          <li>Difficulty selection is mirrored to <code>localStorage</code> for instant, offline-safe reads by the engine, with the backend JSON feed as the source of truth.</li>
          <li>No service worker is registered anywhere in the app; "Add to Home Screen" support is handled manually (see Help &amp; Support) rather than through full PWA installability.</li>
        </ul>
      </section>

      <section>
        <h2>Version</h2>
        <p>ShadowKeep v1.0.0</p>
      </section>

      <section>
        <h2>Credits</h2>
        <ul>
          <li>Design, engineering &amp; world-building: ShadowKeep Project</li>
          <li>Rendering engine: Three.js (three.js.org) and the WebGL working group</li>
          <li>Frontend framework: React (react.dev) and the Vite team</li>
          <li>Built with assistance from Claude</li>
        </ul>
      </section>
    </article>
  );
}
