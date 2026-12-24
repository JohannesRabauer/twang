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
  g.songs[0] = { 3: { notes: [0] }, 4: { notes: [0] } };
  const at = sec => { g.phase = (sec / bar + 1) % 1; return T.multNow(g); };
  assert.equal(at(0), 2);
  assert.equal(at(T.LATE - .01), 2);
  assert.equal(at(-T.EARLY + .01), 2);
  assert.equal(at(T.LATE + .02), 1);
  assert.equal(at(-T.EARLY - .02), 1);
});

test('a number and the steady beat multiply, off both a band is worth its plain points, and a new loop does not count itself', () => {
  const run = phase => {
    const g = T.newGame('calm', 3);
    g.songs[0] = { 5: { notes: [0] }, 6: { notes: [0] } };
    g.phase = phase; assert.equal(select(g, 3), 3);
    return T.snap(g);
  };
  assert.equal(run(0).pts, 40, 'number 2 and beat 2');
  assert.equal(run(.45).pts, 10);
  const g = T.newGame('calm', 3); g.phase = 0; select(g, 4);
  assert.equal(T.snap(g).pts, 80);
  assert.ok(g.songs[0][4]);
});

test('enough different shapes start the chorus, which multiplies every band and ends the verse', () => {
  const g = T.newGame('calm', 3);
  g.phase = .45;
  let r;
  for (const n of [3, 4, 5]) { assert.equal(select(g, n), n); r = T.snap(g); }
  assert.ok(r.began); assert.equal(g.chorus.left, T.CHORUS_BANDS);
  assert.equal(T.multNow(g), 3, 'the same at any time of the bar');
  for (let i = 0; i < T.CHORUS_BANDS; i++) { assert.equal(select(g, 3), 3); r = T.snap(g); assert.equal(r.mult, 3); assert.equal(r.chorus, i + 1); }
  assert.ok(r.ended); assert.equal(g.chorus, null); assert.deepEqual(g.songs[0], {}); assert.equal(T.need(g), 4);
  select(g, 3); T.snap(g);
  // the log alone is enough to play the song again
  const again = [{}, {}]; g.log.forEach(e => T.addLoop(again, e));
  assert.deepEqual(again, g.songs);
});

test('each earlier chorus makes the next one louder', () => {
  const g = T.newGame('calm', 3); g.verse = 3;
  g.songs[0] = { 3: { notes: [0] }, 4: { notes: [0] }, 6: { notes: [0] }, 7: { notes: [0] } }; g.phase = .45; select(g, 5);
  assert.ok(T.snap(g).began); assert.equal(T.multNow(g), 5 + 3);
});

test('staying on the beat counts double, then three times, and a miss only starts again', () => {
  const g = T.newGame('calm', 3), kind = [], paid = [];
  for (const phase of [.25, .5, .75, .4, .25]) {
    g.songs = [{}, {}]; g.phase = phase; select(g, 3);
    const w = T.worth(g, 3, g.sel.filter(id => g.pins.find(p => p.id === id).pearl).length), r = T.snap(g);
    assert.equal(r.pts, w, 'the button tells the truth'); kind.push(r.beat); paid.push(r.mult);
  }
  assert.deepEqual(kind, [true, true, true, false, true]); assert.deepEqual(paid, [2, 3, 3, 1, 2]);
  assert.equal(g.bestStreak, 3); assert.equal(g.inTime, 4);
});

test('after a chorus the game waits until one of two extras is picked', () => {
  const g = T.newGame('rush', 5); g.pool = T.perkPool(0);
  g.songs[0] = { 6: { notes: [0] }, 7: { notes: [0] } }; g.phase = .45; select(g, 3); T.snap(g);
  for (let i = 0; i < 2000 && !g.offer; i++) T.step(g);
  assert.equal(new Set(g.offer).size, 2);
  const t = g.t, [a, b] = g.offer; T.step(g); assert.equal(g.t, t); select(g, 3); assert.equal(T.snap(g), null); g.sel = [];
  assert.ok(!T.pick(g, 'nothing')); assert.ok(T.pick(g, a)); assert.equal(g.offer, null); assert.ok(g.perks[a] && !g.perks[b]);
  T.step(g); assert.ok(g.t > t);
  assert.equal(T.perkPool(0).length, 6); assert.equal(T.perkPool(99).length, T.PERKS.length);
});

test('extras do what they say', () => {
  const g = T.newGame('calm', 3); g.phase = .45;
  assert.deepEqual([3, 4, 5, 7].map(n => T.worth(g, n)), [10, 40, 120, 1200]);
  g.perks = { small: true, big: true };
  assert.deepEqual([3, 4, 5, 7].map(n => T.worth(g, n)), [30, 120, 120, 2400]);
  g.pins = pts([[10, 10], [50, 10], [50, 50], [10, 50], [30, 30]]); g.sel = [1, 2, 3, 4];
  assert.ok(!T.look(g).ok); g.perks.slack = true; assert.ok(T.look(g).ok);
  g.phase = .25 + .14 / 2.5; assert.ok(!T.onBeat(g)); g.perks.window = true; assert.ok(T.onBeat(g));
});

test('rush: the chorus fills the board, holds every pin back and runs out by the clock', () => {
  const g = T.newGame('rush', 5);
  g.songs[0] = { 6: { notes: [0] }, 7: { notes: [0] } }; g.phase = .45; select(g, 3);
  assert.ok(T.snap(g).began); assert.equal(g.pins.length, T.FULL);
  let n = 0; while (g.chorus) { n++; assert.ok(!T.step(g).some(e => e.land)); }
  assert.ok(Math.abs(n - T.CHORUS_TIME * 60) <= 1);
});

test('rush: a drum roll warns, then lands its pins at once with a joker last', () => {
  const g = T.newGame('rush', 5); select(g, 3); T.snap(g); g.pins.push(...T.newGame('calm', 77).pins.slice(0, 6).map(p => ({ ...p, id: p.id + 900 }))); g.t = g.rollAt;
  let roll = 0, landed = [], wait = 0;
  for (let i = 0; i < 400 && landed.length < 4; i++) for (const e of T.step(g)) { if (e.roll) { roll = e.roll; wait = i; } if (e.land && roll) { if (!landed.length) wait = i - wait; landed.push(e.land); } }
  assert.equal(roll, 4); assert.ok(wait > 60, 'there is a warning'); assert.ok(landed[3].joker && !landed[0].joker);
});

test('a joker adds the smallest shape that is missing', () => {
  const s = [{ 3: { notes: [0] } }, {}];
  assert.equal(T.addLoop(s, { n: 5, who: 0, notes: [1], dot: 1, joker: true }).extra, 4);
  assert.deepEqual(T.shapesOf(s[0]), [3, 4, 5]);
});

test('bands: soft may trap one pin, pearl ignores moments, beat counts one more', () => {
  const p = pts([[10, 10], [50, 10], [50, 50], [10, 50], [30, 30], [20, 40]]);
  assert.equal(T.check(p.slice(0, 5), [1, 2, 3, 4], 1).ok, true);
  assert.equal(T.check(p, [1, 2, 3, 4], 1).ok, false);
  const at = kind => { const g = T.newGame('calm', 3, 0, kind); g.songs[0] = { 3: { notes: [0] }, 6: { notes: [0] } }; return [T.multNow(g), T.need(g)]; };
  assert.deepEqual(at('classic'), [2, 3]); assert.deepEqual(at('pearl'), [1, 3]); assert.deepEqual(at('beat'), [3, 4]);
  const g = T.newGame('calm', 3, 0, 'soft'); g.pins = p.slice(0, 5); g.sel = [1, 2, 3, 4]; T.snap(g);
  assert.ok(!g.pins.some(q => q.id === 5), 'the trapped pin goes too');
});

test('in a duel only a band on a moment silences the rival, and only the same shape', () => {
  const make = dot => { const s = [{}, { 4: { notes: [0] }, 5: { notes: [0] } }]; return [s, T.addLoop(s, { n: 4, who: 0, notes: [0], dot }, true)]; };
  let [s, r] = make(1); assert.ok(!r.silenced && s[1][4]);
  [s, r] = make(2); assert.ok(r.silenced && !s[1][4] && s[1][5] && s[0][4]);
});

test('a duel gives both players eight turns and keeps the board the same size', () => {
  const g = T.newGame('duel', 9), turns = [0, 0];
  while (!g.over) { turns[g.turn]++; select(g, 3 + g.turns % 3); assert.ok(T.snap(g)); assert.equal(g.pins.length, T.DUEL_PINS); }
  assert.deepEqual(turns, [8, 8]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(k => T.turnOf({ first: 0 }, k)), [0, 1, 1, 0, 0, 1]);
});

test('the last two turns of each player count double', () => {
  const g = T.newGame('duel', 9), pay = [];
  while (!g.over) { const who = g.turn; g.phase = .45; g.songs = [{}, {}]; select(g, 3); pay.push([who, T.snap(g).pts / (g.log.at(-1).pearls + 1)]); }
  assert.deepEqual(pay.slice(-5).map(p => p[1]), [10, 20, 20, 20, 20]);
  assert.equal(pay.slice(-4).filter(p => p[0] === 0).length, 2);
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

test('rush: a band on the beat holds the pins back, a band off it does not', () => {
  const landed = phase => {
    const g = T.newGame('rush', 5); g.verse = 1;
    g.songs[0] = { 5: { notes: [0] }, 6: { notes: [0] } };
    g.phase = phase; select(g, 3); T.snap(g);
    let n = 0; while (!T.step(g).some(e => e.land)) n++;
    return n;
  };
  assert.ok(Math.abs(landed(0) - landed(.45) - T.HOLD * 60) <= 1);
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
