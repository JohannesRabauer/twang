// Bots of different skill play the real rules. These bounds keep the tuning honest.
// One file per mode, so node runs them at the same time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, duel } from '../tools/bots.js';

test('duel: the better song wins, whoever starts', () => {
  assert.ok(duel(BOTS.goodSong, BOTS.goodBeat, 12).wins > .7);
  assert.ok(duel(BOTS.good, BOTS.casual, 12).wins > .7);
  const even = duel(BOTS.expert, BOTS.expert, 16).firstWins;
  assert.ok(even > .2 && even < .8, `first player wins ${even}`);
});
