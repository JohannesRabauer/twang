// Saved scores and settings. The game also runs when storage is blocked.
const KEY = 'twang.v1';
const blank = { best: { rush: 0, calm: 0 }, day: { date: 0, score: 0 }, wins: [0, 0], shapes: {}, goals: [], kind: 'classic', records: {}, runs: 0, mute: false, lang: '' };
// Saves from before the goals existed count as played.
const tidy = s => { if (!Array.isArray(s.goals)) s.goals = []; if (!s.records || typeof s.records !== 'object') s.records = {}; if (!s.runs && (s.best.rush || s.best.calm || s.day.score)) s.runs = 1; return s; };
export function load() {
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') return tidy({ ...structuredClone(blank), ...o }); } catch (e) { /* start fresh */ }
  return structuredClone(blank);
}
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* play on without saving */ } }
// Each band keeps its own record. Records from before belong to the plain band.
export const bestOf = (s, mode, kind = 'classic') => (kind === 'classic' ? s.best[mode] : s.records[mode + '.' + kind]) || 0;
export const setBest = (s, mode, kind, score) => { if (kind === 'classic') s.best[mode] = score; else s.records[mode + '.' + kind] = score; };
