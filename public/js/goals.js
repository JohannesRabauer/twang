// Goals across runs, in the order they appear. Three are open at a time and each teaches
// something the game rewards. Finished goals unlock bands that change how you play.
import { KINDS } from './rules.js';

// what: how a goal is measured. n: how much is needed. Text comes from strings.js.
export const GOALS = [
  ['corners', 4], ['chorus', 1], ['corners', 5], ['dot', 2], ['pearl', 1], ['perfect', 3],
  ['joker', 1], ['corners', 6], ['chorus', 2], ['inChorus', 3], ['band', 1000], ['calmSnaps', 20],
  ['dot', 3], ['chorus', 3], ['corners', 7], ['dailyPerfect', 8], ['rushTime', 120], ['band', 5000],
  ['pearl', 2], ['perfect', 12], ['chorus', 4], ['corners', 8], ['chorusMult', 10], ['band', 25000],
].map(([what, n]) => ({ what, n, id: what + n }));
export const UNLOCK = { classic: 0, soft: 3, pearl: 7, beat: 12 };

const most = (g, f) => g.log.reduce((m, e) => Math.max(m, f(e)), 0);
const measure = {
  corners: g => most(g, e => e.n),
  chorus: g => g.choruses,
  dot: g => most(g, e => e.chorus ? 0 : e.mult),
  pearl: g => most(g, e => e.pearls),
  perfect: g => g.perfect,
  joker: g => most(g, e => e.joker ? 1 : 0),
  inChorus: g => most(g, e => e.chorus || 0),
  band: g => most(g, e => e.pts),
  calmSnaps: g => g.mode === 'calm' ? g.snaps : 0,
  dailyPerfect: g => g.mode === 'daily' ? g.perfect : 0,
  rushTime: g => g.mode === 'rush' ? Math.floor(g.t) : 0,
  chorusMult: g => most(g, e => e.chorus ? e.mult : 0),
};
export const progress = (goal, g) => Math.min(goal.n, measure[goal.what](g));
export const open = done => GOALS.filter(q => !done.includes(q.id)).slice(0, 3);
export const unlocked = done => KINDS.filter(k => done.filter(id => GOALS.some(q => q.id === id)).length >= UNLOCK[k]);
