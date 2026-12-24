// Simple players of different skill, used to tune the game and to test its balance.
import { newGame, step, snap, bestBand, check, moments, multNow, grooveNow, pick, perkPool, BEATS, shapesOf, barTime, random, hull, PAY, cap9, DT, DAILY, need, DUEL_TURNS, turnOf } from '../public/js/rules.js';

// see: most corners it can spot. think: seconds per band. time: how it uses the beat. song: values missing shapes.
export const BOTS = {
  beginner: { see: 4, think: 4.2, time: 'none' },
  casual: { see: 5, think: 3.4, time: 'none' },
  casualBeat: { see: 5, think: 3.4, time: 'soon' },
  good: { see: 6, think: 2.8, time: 'none' },
  goodBeat: { see: 6, think: 2.8, time: 'soon' },
  goodSong: { see: 6, think: 2.8, time: 'soon', song: true },
  songDeaf: { see: 6, think: 2.8, time: 'none', song: true },
  songBeat: { see: 6, think: 2.8, time: 'beat', song: true }, // steady beat only, no dots
  expert: { see: 8, think: 2, time: 'soon', song: true },
  // dull strategies that must not win
  triangles: { see: 3, think: 1.2, time: 'none' },
  trianglesOne: { see: 3, think: 1.2, time: 'one' },
  mash: { see: 4, think: 1.8, time: 'none' },
};

// Best total a song can still earn when every shape up to max is on offer.
const memo = new Map();
function plan(own, rest, max) {
  if (rest <= 0) return 0;
  const key = own.slice().sort().join('') + '|' + rest + '|' + max;
  if (memo.has(key)) return memo.get(key);
  let v = 0;
  for (let n = 3; n <= max; n++) v = Math.max(v, PAY[n] * (own.length || 1) + plan(own.includes(n) ? own : [...own, n], rest - 1, max));
  memo.set(key, v);
  return v;
}
function choose(g, b, rng) {
  const best = hull(bestBand(g.pins));
  const max = Math.min(b.see, best.length);
  let k = max;
  const duel = g.mode === 'duel', own = shapesOf(g.songs[g.turn]);
  if (b.song && !duel && !g.chorus && g.pins.length <= 24) {
    // Any missing shape brings the chorus closer; the size of the band is weighed against that.
    const more = need(g) - own.length, worth = 3 * PAY[cap9(max)] * need(g) / Math.max(1, more);
    let top = -1;
    for (let n = 3; n <= max; n++) { const s = cap9(n), v = PAY[s] * (own.length || 1) + (own.includes(s) ? 0 : worth); if (v > top) { top = v; k = n; } }
  }
  if (b.song && duel) {
    const theirs = shapesOf(g.songs[1 - g.turn]);
    const left = who => { let c = 0; for (let k = g.turns; k < 2 * DUEL_TURNS; k++) c += turnOf(g, k) === who; return c; };
    let top = -1e9;
    for (let n = 3; n <= max; n++) {
      const s = cap9(n);
      let v = PAY[s] * (own.length || 1) + plan(own.includes(s) ? own : [...own, s], left(g.turn) - 1, cap9(max));
      v -= plan(own.length > 1 ? theirs.filter(x => x !== s) : theirs, left(1 - g.turn), cap9(max));
      if (v > top) { top = v; k = n; }
    }
  }
  // an empty convex band stays empty when corners are left out
  const h = best.slice();
  while (h.length > k) h.splice(Math.floor(random(rng) * h.length), 1);
  return h.map(p => p.id);
}
// Seconds until the moment this bot wants.
function wait(g, b) {
  if (b.time === 'none') return 0;
  const bar = barTime(g), phase = g.phase, value = at => { g.phase = at; const v = multNow(g) * (1 + grooveNow(g)); g.phase = phase; return v; };
  let best = 0, top = value(phase);
  if (b.time === 'one') return (1 - g.phase) * bar;
  const dots = b.time === 'beat' ? [] : moments(shapesOf(g.songs[g.turn])).filter(m => m.n > 1).map(m => m.at);
  for (const at of [...dots, ...Array.from({ length: BEATS }, (_, i) => i / BEATS)]) {
    const d = ((at - g.phase + 1) % 1) * bar;
    const cost = g.mode === 'rush' ? 1 + d * (g.pins.length > 24 ? 1.2 : .35) : 1;
    const v = value(at);
    if (v / cost > top) { top = v / cost; best = d; }
  }
  return best;
}
export function play(mode, seed, bots, limit = 500, first = 0, kind = 'classic', goals = 0) {
  const g = newGame(mode, seed, first, kind), rng = { s: seed ^ 0x5bd1e995 };
  bots = Array.isArray(bots) ? bots : [bots, bots];
  if (mode !== 'duel' && goals >= 0) g.pool = perkPool(goals);
  let left = bots[g.turn].think, held = -1, time = 0;
  while (!g.over && time < limit) {
    time += DT;
    if (g.offer) pick(g, g.offer[Math.floor(random(rng) * 2)]);
    const turn = g.turn;
    if (step(g).some(e => 'timeout' in e) || g.over) { left = bots[g.turn].think; held = -1; g.sel = []; continue; }
    g.live = true;
    const b = bots[turn];
    if (held < 0) {
      left -= DT;
      if (left <= 0) { g.sel = choose(g, b, rng); held = wait(g, b); if (held > 0) held += (random(rng) - .5) * .16; }
    } else held -= DT;
    if (held <= 0 && g.sel.length || held >= 0 && g.sel.length && !check(g.pins, g.sel).ok) {
      if (check(g.pins, g.sel).ok) { snap(g); left = bots[g.turn].think * (.7 + .6 * random(rng)); }
      else { g.sel = []; left = b.think * .4; }
      held = -1;
    }
  }
  return { g, time };
}
export const median = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
export function series(mode, bot, n = 30, kind = 'classic') {
  const r = Array.from({ length: n }, (_, i) => play(mode, 1000 + i * 77, bot, 500, 0, kind));
  return { score: median(r.map(x => x.g.scores[0])), time: median(r.map(x => x.time)), snaps: median(r.map(x => x.g.snaps)), choruses: median(r.map(x => x.g.choruses)), together: r.reduce((a, x) => a + x.g.together, 0) / r.reduce((a, x) => a + x.g.snaps, 0), longest: Math.max(...r.map(x => x.time)) };
}
export function duel(a, b, n = 60) {
  let wins = 0, firstWins = 0;
  for (let i = 0; i < n; i++) {
    const first = i % 2, { g } = play('duel', 500 + (i >> 1) * 91, [a, b], 500, first);
    if (g.scores[0] > g.scores[1]) wins++;
    if (g.scores[first] > g.scores[1 - first]) firstWins++;
  }
  return { wins: wins / n, firstWins: firstWins / n };
}
