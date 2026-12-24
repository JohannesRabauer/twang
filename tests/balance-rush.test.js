// Bots of different skill play the real rules. These bounds keep the tuning honest.
// One file per mode, so node runs them at the same time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, series } from '../tools/bots.js';

test('rush: skill pays, the beat pays, the song pays, and everyone ends', () => {
  const r = Object.fromEntries(['beginner', 'casual', 'good', 'goodBeat', 'goodSong', 'songDeaf', 'expert', 'triangles', 'mash'].map(k => [k, series('rush', BOTS[k], 6)]));
  assert.ok(r.beginner.time > 30 && r.beginner.time < 100, `beginner lasts ${r.beginner.time}`);
  assert.ok(r.casual.score > 2 * r.beginner.score);
  assert.ok(r.good.score > 2 * r.casual.score);
  assert.ok(r.goodSong.score > 1.1 * r.songDeaf.score, 'the same song without timing earns less');
  assert.ok(r.goodSong.score > 1.1 * r.goodBeat.score, 'a varied song beats the biggest band');
  assert.ok(r.expert.score > 3 * r.goodSong.score);
  assert.ok(r.expert.longest < 300, `expert lasts ${r.expert.longest}`);
  assert.ok(r.triangles.longest < 240 && r.triangles.score < .5 * r.casual.score);
  assert.ok(r.mash.score < r.casual.score);
});
