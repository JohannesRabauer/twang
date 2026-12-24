import test from 'node:test';
import assert from 'node:assert/strict';
import { GOALS, UNLOCK, open, progress, unlocked } from '../public/js/goals.js';
import { play, BOTS } from '../tools/bots.js';

test('three goals are open at a time, and finished ones unlock bands', () => {
  const ids = GOALS.map(q => q.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(open([]).map(q => q.id), ids.slice(0, 3));
  assert.deepEqual(open(ids.slice(0, 1)).map(q => q.id), ids.slice(1, 4));
  assert.equal(open(ids).length, 0);
  assert.equal(new Set(open(ids.slice(0, 4)).map(q => q.what)).size, 3, 'three different sorts');
  assert.deepEqual(unlocked([]), ['classic']);
  assert.deepEqual(unlocked(ids.slice(0, UNLOCK.pearl)), ['classic', 'soft', 'pearl']);
  assert.deepEqual(unlocked(['no such goal', 'x', 'y']), ['classic']);
});

test('goals last for many runs: a decent player needs more than ten, a beginner still gets the first ones', () => {
  const runs = (bot, max) => {
    const done = []; let n = 0;
    while (n < max && open(done).length) {
      const { g } = play(n % 3 ? 'rush' : 'calm', 40 + n++ * 13, bot);
      for (const q of open(done)) if (progress(q, g) >= q.n) done.push(q.id);
    }
    return { n, done: done.length };
  };
  const b = runs(BOTS.beginner, 6), e = runs(BOTS.goodSong, 14);
  assert.ok(b.done >= 2, `beginner finished ${b.done}`);
  assert.ok(e.done >= 10 && e.done < GOALS.length, `good player finished ${e.done}`);
});

test('saves from before the goals still load', async () => {
  const old = { best: { rush: 4200, calm: 0 }, day: { date: 1, score: 2 }, wins: [1, 2], shapes: { 5: 3 }, mute: true, lang: 'de' };
  globalThis.localStorage = { getItem: () => JSON.stringify(old), setItem() {} };
  const { load, bestOf, setBest } = await import('../public/js/store.js'), s = load();
  assert.equal(s.best.rush, 4200); assert.deepEqual(s.wins, [1, 2]); assert.equal(s.lang, 'de');
  assert.equal(bestOf(s, 'rush'), 4200); assert.equal(bestOf(s, 'rush', 'soft'), 0);
  setBest(s, 'rush', 'soft', 77); assert.equal(bestOf(s, 'rush', 'soft'), 77); assert.equal(s.best.rush, 4200, 'each band has its own record');
  assert.deepEqual(s.goals, []); assert.equal(s.kind, 'classic'); assert.equal(s.runs, 1);
});
