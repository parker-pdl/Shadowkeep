import InstallPrompt from '../components/InstallPrompt.jsx';

// /help — FAQ, troubleshooting, and a contact link. Deliberately
// text-only (no images/3D) so it's lightweight on slow connections.
export default function Help() {
  return (
    <article className="static-page help-page">
      <h1>Help &amp; Support</h1>

      <section>
        <h2>FAQ</h2>
        <dl className="faq">
          <dt>How do I change difficulty mid-game?</dt>
          <dd>Return to Home and pick a new tier in the Difficulty Selection module — it applies the next time you press Start Game.</dd>

          <dt>What does Permadeath do?</dt>
          <dd>Only available on Devilishly Difficult. If enabled and the enemy catches you, that run ends permanently — no respawn, and the result is logged to your difficulty history as a death.</dd>

          <dt>Where is my data stored?</dt>
          <dd>Difficulty, settings, and stats are saved instantly to your browser&apos;s localStorage, and synced to a small JSON file feed on the server whenever it&apos;s reachable.</dd>

          <dt>Can I install ShadowKeep like an app?</dt>
          <dd>Yes — see the install steps below. It isn&apos;t a registered Progressive Web App (no service worker), but every major mobile browser supports adding it to your home screen manually.</dd>
        </dl>
      </section>

      <section>
        <h2>Troubleshooting</h2>
        <ul>
          <li><strong>Black screen on Start Game:</strong> your device or browser may not support WebGL. Try updating your browser, or enable hardware acceleration in browser settings.</li>
          <li><strong>Choppy performance:</strong> lower Graphics quality and turn off High-Density 3D Mode in Settings.</li>
          <li><strong>Settings/Stats not saving:</strong> check that your browser allows localStorage (private/incognito tabs sometimes block it) and that the backend server is running.</li>
          <li><strong>Touch controls missing on mobile:</strong> the on-screen joystick appears automatically on touch devices once a run starts — rotate to landscape for the most room.</li>
        </ul>
      </section>

      <section>
        <h2>Add this app to your home screen</h2>
        <InstallPrompt />
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Still stuck? Email <a href="mailto:support@shadowkeep.game">support@shadowkeep.game</a> with a
          description of the issue, your device/browser, and (if possible) a screenshot.
        </p>
      </section>
    </article>
  );
}
