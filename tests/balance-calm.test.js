// Bots of different skill play the real rules. These bounds keep the tuning honest.
// One file per mode, so node runs them at the same time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, series } from '../tools/bots.js';

test('calm: a varied song beats always taking the biggest band', () => {
  const beat = series('calm', BOTS.goodBeat, 6), song = series('calm', BOTS.goodSong, 6), tri = series('calm', BOTS.triangles, 6);
  assert.ok(song.score > 1.2 * beat.score, `${song.score} against ${beat.score}`);
  assert.ok(tri.score < .1 * beat.score);
});
