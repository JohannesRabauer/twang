import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/js/rules.js';

const pts = a => a.map(([x, y], i) => ({ id: i + 1, x, y }));
// Band with the wanted number of corners, taken from the best one on the board.
function select(g, n) {
  const h = T.hull(T.bestBand(g.pins));
  while (h.length > n) h.pop();
  g.sel = h.map(p => p.id);
  return h.length;
}

test('a band is good only when every chosen pin is a corner and none is inside', () => {
  const p = pts([[10, 10], [50, 10], [50, 50], [10, 50], [30, 30], [80, 80]]);
  assert.equal(T.check(p, [1, 2, 3]).ok, true);
  assert.equal(T.check(p, [1, 2]).ok, false);
  assert.deepEqual(T.check(p, [1, 2, 6, 4]).bad.sort(), [3, 5]);
  assert.deepEqual(T.check(p, [1, 2, 3, 4, 5]).bad, [5]);
});

test('bestBand finds the largest empty band (checked against brute force)', () => {
  for (let s = 1; s <= 6; s++) {
    const { pins } = T.newGame('calm', s);
    let top = 0;
    for (let m = 1; m < 1 << pins.length; m++) {
      const sel = pins.filter((_, i) => m >> i & 1).map(p => p.id);
      if (sel.length > top && T.check(pins, sel).ok) top = sel.length;
    }
    const b = T.bestBand(pins);
    assert.equal(b.length, top);
    assert.ok(T.check(pins, b.map(p => p.id)).ok);
  }
});

test('shapes beat together exactly where polyrhythms meet', () => {
  const both = s => T.moments(s).filter(m => m.n > 1).map(m => [+m.at.toFixed(4), m.n]);
  assert.deepEqual(both([3, 4]), [[0, 2]]);
  assert.deepEqual(both([4, 6]), [[0, 2], [.5, 2]]);
  assert.deepEqual(both([3, 6]), [[0, 2], [.3333, 2], [.6667, 2]]);
  assert.deepEqual(both([3, 4, 6]), [[0, 3], [.3333, 2], [.5, 2], [.6667, 2]]);
  assert.equal(T.moments(T.SHAPES)[0].n, 7);
  assert.equal(T.moments([5]).length, 5);
});

test('the multiplier counts only inside the window around a moment', () => {
  const g = T.newGame('calm', 1), bar = T.barTime(g);
  g.songs[0] = { 3: { left: 6, notes: [0] }, 4: { left: 6, notes: [0] } };
  const at = sec => { g.phase = (sec / bar + 1) % 1; return T.multNow(g); };
  assert.equal(at(0), 2);
  assert.equal(at(T.LATE - .01), 2);
  assert.equal(at(-T.EARLY + .01), 2);
  assert.equal(at(T.LATE + .02), 1);
  assert.equal(at(-T.EARLY - .02), 1);
});

test('snapping on a moment multiplies, off it does not, and a new loop does not count itself', () => {
  const run = phase => {
    const g = T.newGame('calm', 3);
    g.songs[0] = { 5: { left: 6, notes: [0] }, 6: { left: 6, notes: [0] } };
    g.phase = phase; assert.equal(select(g, 3), 3);
    return T.snap(g);
  };
  assert.equal(run(0).pts, 20);
  assert.equal(run(.5).pts, 10);
  const g = T.newGame('calm', 3); g.phase = 0; select(g, 4);
  assert.equal(T.snap(g).pts, 40);
  assert.ok(g.songs[0][4]);
});

test('alone, a loop fades out after LIFE snaps of other shapes', () => {
  const songs = [{}, {}], e = n => ({ n, who: 0, notes: [0], mult: 1 });
  T.addLoop(songs, e(3));
  for (let i = 1; i < T.LIFE; i++) T.addLoop(songs, e(4));
  assert.ok(songs[0][3]);
  T.addLoop(songs, e(4));
  assert.ok(!songs[0][3] && songs[0][4]);
});

test('in a duel only a band on a moment silences the rival, and only the same shape', () => {
  const make = mult => { const s = [{}, { 4: { left: 6, notes: [0] }, 5: { left: 6, notes: [0] } }]; return [s, T.addLoop(s, { n: 4, who: 0, notes: [0], mult }, true)]; };
  let [s, r] = make(1); assert.ok(!r.silenced && s[1][4]);
  [s, r] = make(2); assert.ok(r.silenced && !s[1][4] && s[1][5] && s[0][4]);
});

test('a duel gives both players eight turns and keeps the board the same size', () => {
  const g = T.newGame('duel', 9), turns = [0, 0];
  while (!g.over) { turns[g.turn]++; select(g, 3 + g.turns % 3); assert.ok(T.snap(g)); assert.equal(g.pins.length, T.DUEL_PINS); }
  assert.deepEqual(turns, [8, 8]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(k => T.turnOf({ first: 0 }, k)), [0, 1, 1, 0, 0, 1]);
});

test('running out of time passes the turn, or snaps a finished band without a bonus', () => {
  const g = T.newGame('duel', 4), run = () => { for (let i = 0; i < 2000; i++) { const e = T.step(g).find(x => 'timeout' in x); if (e) return e; } };
  for (let i = 0; i < 1200; i++) T.step(g);
  assert.equal(g.clock, T.DUEL_CLOCK, 'the clock waits for the first touch');
  T.toggle(g, g.pins[0].id);
  assert.equal(run().timeout, null); assert.equal(g.turn, 1); assert.deepEqual(g.sel, []);
  select(g, 4);
  const e = run(); assert.equal(e.timeout.pts % 40, 0); assert.equal(e.timeout.mult, 1); assert.ok(g.scores[1] > 0);
});

test('rush: the clock starts with the first snap, and a full board ends the run after a countdown', () => {
  const g = T.newGame('rush', 5);
  for (let i = 0; i < 600; i++) T.step(g);
  assert.equal(g.pins.length, 12);
  select(g, 3); T.snap(g);
  let n = 0; while (!g.over && n++ < 60 * 300) T.step(g);
  assert.equal(g.over, 'full'); assert.equal(g.pins.length, T.CAP); assert.equal(T.snap(g), null);
});

test('rush: a band on a moment holds the pins back, a band off it does not', () => {
  const landed = phase => {
    const g = T.newGame('rush', 5);
    g.songs[0] = { 5: { left: 8, notes: [0] }, 6: { left: 8, notes: [0] } };
    g.phase = phase; select(g, 3); T.snap(g);
    let n = 0; while (!T.step(g).some(e => e.land)) n++;
    return n;
  };
  assert.ok(Math.abs(landed(0) - landed(.5) - T.HOLD * 2 * 60) <= 1);
});

test('the same seed gives the same daily board, whatever the player waits', () => {
  const a = T.newGame('daily', 20261224), b = T.newGame('daily', 20261224);
  for (let i = 0; i < 20; i++) {
    for (let k = 0; k < i * 7; k++) T.step(b);
    select(a, 4 + i % 2); select(b, 4 + i % 2); T.snap(a); T.snap(b);
    assert.deepEqual(a.pins, b.pins);
  }
  assert.equal(a.over, 'done');
});
