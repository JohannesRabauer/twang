// node tools/bots-report.mjs [rush|calm|daily|duel ...] [games]   Each mode runs in its own process.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BOTS, series, duel } from './bots.js';
const args = process.argv.slice(2), games = Number(args.find(a => /^\d+$/.test(a))) || 12, modes = args.filter(a => !/^\d+$/.test(a));
if (modes.length !== 1) {
  for (const m of modes.length ? modes : ['rush', 'calm', 'daily', 'duel']) {
    let out = '';
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), m, String(games)]);
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', () => console.log(out));
  }
} else if (modes[0] === 'duel') {
  console.log('duel');
  for (const [a, b] of [['goodSong', 'goodBeat'], ['goodBeat', 'good'], ['good', 'casual'], ['goodSong', 'goodSong'], ['expert', 'goodSong']]) {
    const r = duel(BOTS[a], BOTS[b], games * 4);
    console.log(`${a} beats ${b}: ${(r.wins * 100).toFixed(0)}%, first player wins ${(r.firstWins * 100).toFixed(0)}%`);
  }
} else {
  console.log(modes[0]);
  for (const [k, b] of Object.entries(BOTS)) {
    const r = series(modes[0], b, games);
    console.log(k.padEnd(13), String(r.score).padStart(8), `${r.time.toFixed(0)}s (longest ${r.longest.toFixed(0)}s)`.padEnd(24), `${r.snaps} snaps`.padEnd(10), `${(r.together * 100).toFixed(0)}% together`.padEnd(14), `${r.choruses} choruses`);
  }
}
