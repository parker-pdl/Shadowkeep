import { useEffect, useState } from 'react';

function detectPlatform() {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const isEdge = /Edg\//.test(ua);
  const isAndroid = /Android/.test(ua);
  if (isIOS) return 'ios';
  if (isEdge) return 'edge';
  if (isAndroid) return 'android';
  return 'other';
}

const STEPS = {
  ios: ['Open ShadowKeep in Safari.', 'Tap the Share icon (square with an arrow) in the toolbar.', 'Scroll down and tap "Add to Home Screen".', 'Tap "Add" — the ShadowKeep icon now launches full-screen, no browser chrome.'],
  android: ['Open ShadowKeep in Chrome.', 'Tap the ⋮ menu in the top-right corner.', 'Tap "Add to Home screen" (or "Install app").', 'Confirm — ShadowKeep now opens like an installed app.'],
  edge: ['Open ShadowKeep in Microsoft Edge.', 'Click the ⋯ menu in the top-right corner.', 'Choose "Apps" → "Install this site as an app".', 'Confirm — ShadowKeep gets its own taskbar / Start Menu shortcut.'],
  other: ['Open ShadowKeep in your mobile browser.', 'Open the browser menu.', 'Look for "Add to Home screen" or "Install app".', 'Confirm — a ShadowKeep icon will appear on your home screen.'],
};

const LABELS = { ios: 'iOS Safari', android: 'Android Chrome', edge: 'Windows Edge', other: 'Your Browser' };

// Manual "Add to Home Screen" instructions. Because the app intentionally
// has no service worker, browsers won't show an automatic install prompt —
// this panel is the deliberate substitute, with platform-specific steps.
export default function InstallPrompt({ compact = false }) {
  const [platform, setPlatform] = useState('other');
  const [open, setOpen] = useState(!compact);

  useEffect(() => setPlatform(detectPlatform()), []);

  if (compact && !open) {
    return (
      <button type="button" className="install-prompt__open" onClick={() => setOpen(true)}>
        Add ShadowKeep to your home screen
      </button>
    );
  }

  return (
    <div className="install-prompt">
      <h3>Install ShadowKeep on {LABELS[platform]}</h3>
      <p className="install-prompt__note">
        ShadowKeep doesn&apos;t use a traditional installable Progressive Web App — there&apos;s no
        service worker. It still works as a home-screen shortcut on every major mobile browser; just
        follow the steps below once.
      </p>
      <ol>
        {STEPS[platform].map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      {compact && (
        <button type="button" className="install-prompt__close" onClick={() => setOpen(false)}>
          Close
        </button>
      )}
    </div>
  );
}
