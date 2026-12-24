// Saved scores and settings. The game also runs when storage is blocked.
const KEY = 'twang.v1';
const blank = { best: { rush: 0, calm: 0 }, day: { date: 0, score: 0 }, wins: [0, 0], shapes: {}, mute: false, lang: '' };
export function load() {
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') return { ...structuredClone(blank), ...o }; } catch (e) { /* start fresh */ }
  return structuredClone(blank);
}
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* play on without saving */ } }
