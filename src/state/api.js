// Thin fetch wrapper around the three JSON-feed endpoints. Every call is
// best-effort: if the backend is briefly unreachable the caller falls back
// to the localStorage cache, so the game stays playable.
//
// In dev, requests go to the relative `/api` path and Vite proxies them to
// the local Express server. In production the frontend (Cloudflare Pages)
// and backend (separate Node host) are deployed independently, so the base
// URL comes from a build-time env var instead.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

async function request(path, options) {
  const res = await fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request to ${path} failed (${res.status})`);
  }
  return res.json();
}

export const fetchDifficultyPresets = () => request('/difficulty/presets');
export const fetchDifficultyConfig = () => request('/difficulty');
export const saveDifficultyConfig = (config) =>
  request('/difficulty', { method: 'POST', body: JSON.stringify(config) });

export const fetchSettings = () => request('/settings');
export const saveSettings = (settings) => request('/settings', { method: 'POST', body: JSON.stringify(settings) });

export const fetchStats = () => request('/stats');
export const saveStats = (stats) => request('/stats', { method: 'POST', body: JSON.stringify(stats) });
export const recordRunResult = (entry) => request('/stats/history', { method: 'POST', body: JSON.stringify(entry) });
