// Goals across runs, in the order they appear. Three are open at a time and each teaches
// something the game rewards. Finished goals unlock bands, and more
// to choose from between two verses.
import { KINDS } from './rules.js';

// what: how a goal is measured. n: how much is needed. Text comes from strings.js.
export const GOALS = [
  ['corners', 4], ['chorus', 1], ['streak', 2], ['corners', 5], ['dot', 2], ['pearl', 1], ['perfect', 3],
  ['joker', 1], ['corners', 6], ['streak', 4], ['chorus', 2], ['inChorus', 3], ['band', 1000], ['calmSnaps', 20],
  ['dot', 3], ['chorus', 3], ['corners', 7], ['dailyPerfect', 8], ['rushTime', 120], ['band', 5000], ['streak', 8],
  ['pearl', 2], ['perfect', 12], ['chorus', 4], ['corners', 8], ['chorusMult', 10], ['band', 25000],
  ['picks', 5], ['calmSnaps', 40], ['dailyPerfect', 14], ['streak', 15], ['rushTime', 180], ['chorus', 7], ['corners', 9], ['band', 250000], ['perfect', 25],
].map(([what, n]) => ({ what, n, id: what + n }));
export const UNLOCK = { classic: 0, soft: 3, pearl: 7, beat: 12 };

const most = (g, f) => g.log.reduce((m, e) => Math.max(m, f(e)), 0);
const measure = {
  corners: g => most(g, e => e.n),
  chorus: g => g.choruses,
  dot: g => most(g, e => e.chorus ? 0 : e.dot),
  streak: g => g.bestStreak,
  picks: g => Object.keys(g.perks).length,
  pearl: g => most(g, e => e.pearls),
  perfect: g => g.perfect,
  joker: g => most(g, e => e.joker ? 1 : 0),
  inChorus: g => most(g, e => e.chorus || 0),
  band: g => most(g, e => e.pts),
  calmSnaps: g => g.mode === 'calm' ? g.snaps : 0,
  dailyPerfect: g => g.mode === 'daily' ? g.perfect : 0,
  rushTime: g => g.mode === 'rush' ? Math.floor(g.t) : 0,
  chorusMult: g => most(g, e => e.chorus ? e.dot : 0),
};
export const progress = (goal, g) => Math.min(goal.n, measure[goal.what](g));
// The next three, each of a different sort as long as that is possible.
export const open = done => {
  const left = GOALS.filter(q => !done.includes(q.id)), one = left.filter((q, i) => left.findIndex(o => o.what === q.what) === i).slice(0, 3);
  return one.length < 3 ? left.slice(0, 3) : one;
};
export const unlocked = done => KINDS.filter(k => done.filter(id => GOALS.some(q => q.id === id)).length >= UNLOCK[k]);
