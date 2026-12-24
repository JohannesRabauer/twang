// Bots of different skill play the real rules. These bounds keep the tuning honest.
// One file per mode, so node runs them at the same time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, series } from '../tools/bots.js';

test('calm: timing pays, triangles do not', () => {
  const deaf = series('calm', BOTS.songDeaf, 8), song = series('calm', BOTS.goodSong, 8), tri = series('calm', BOTS.triangles, 6);
  assert.ok(song.score > 1.15 * deaf.score, `${song.score} against ${deaf.score}`);
  assert.ok(tri.score < .1 * song.score);
});
test('daily: a varied song beats always taking the biggest band', () => {
  const beat = series('daily', BOTS.goodBeat, 8), song = series('daily', BOTS.goodSong, 8);
  assert.ok(song.score > 1.4 * beat.score, `${song.score} against ${beat.score}`);
});
