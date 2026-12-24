// Bots of different skill play the real rules. These bounds keep the tuning honest.
// One file per mode, so node runs them at the same time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, series } from '../tools/bots.js';

test('rush: skill pays, the song pays, everyone hears a chorus, and everyone ends', () => {
  const r = Object.fromEntries(['beginner', 'casual', 'good', 'goodBeat', 'goodSong', 'songDeaf', 'expert', 'triangles', 'mash'].map(k => [k, series('rush', BOTS[k], ['goodSong', 'goodBeat', 'songDeaf'].includes(k) ? 10 : 5)]));
  assert.ok(r.beginner.time > 30 && r.beginner.time < 120, `beginner lasts ${r.beginner.time}`);
  assert.ok(r.casual.score > 2 * r.beginner.score);
  assert.ok(r.good.score > 2 * r.casual.score);
  assert.ok(r.goodSong.score > r.goodBeat.score, 'a varied song beats the biggest band');
  assert.ok(r.goodSong.score > 1.15 * r.songDeaf.score, `playing in time pays: ${r.goodSong.score} to ${r.songDeaf.score}`);
  assert.ok(r.beginner.choruses >= 1, 'even a beginner hears the chorus');
  assert.ok(r.goodSong.choruses >= 4, `a good player gets waves: ${r.goodSong.choruses}`);
  assert.ok(r.expert.score > 3 * r.goodSong.score);
  assert.ok(r.expert.longest < 300, `expert lasts ${r.expert.longest}`);
  assert.ok(r.triangles.longest < 240 && r.triangles.score < .6 * r.casual.score, `triangles ${r.triangles.score}, casual ${r.casual.score}`);
  assert.ok(r.mash.score < .3 * r.goodSong.score, 'speed alone does not replace big bands');
});
