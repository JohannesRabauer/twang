// Paints the board: a cork board framed by a paper tape measure. The tape is one bar of music.
// Everything is flat colour with a dark ink outline, light from the top left, one flat shadow.
import { W, R, BEATS, look, hull, moments, shapesOf, interval, multNow, onBeat } from './rules.js';

export const RIM = 7.5, SIDE = W + 2 * RIM;
export const INK = '#2b1b33', PAPER = '#fff6e0', P1 = '#c8324f', P2 = '#1f6f96', YELLOW = '#ffd23f';
const CORK = '#cf9560', DARK = '#bb8049', LIGHT = '#dcaa78', SHADE = '#2b1b3338', TAU = Math.PI * 2;
const font = s => `900 ${s}px Rockwell,"Rockwell Nova","Roboto Slab","Noto Serif",Cambria,Georgia,serif`;
const still = matchMedia('(prefers-reduced-motion:reduce)');
export const calm = () => still.matches;
export const mine = who => who ? P2 : P1;
const ease = t => { t = Math.min(1, Math.max(0, t)); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const dot = (cx, x, y, r) => { cx.beginPath(); cx.arc(x, y, r, 0, TAU); };

// A point on the tape: 0 is the top middle, then clockwise.
const HALF = W / 2 + RIM / 2, CR = 7, ARC = CR * Math.PI / 2, RUN = 2 * (HALF - CR), LEN = 4 * (RUN + ARC);
export function rimAt(f) {
  let d = ((f % 1 + 1) % 1) * LEN + RUN / 2, q = 0;
  while (d >= RUN + ARC) { d -= RUN + ARC; q++; }
  let x, y;
  if (d < RUN) { x = -HALF + CR + d; y = -HALF; }
  else { const a = (d - RUN) / CR; x = HALF - CR + CR * Math.sin(a); y = -HALF + CR - CR * Math.cos(a); }
  for (q %= 4; q > 0; q--) [x, y] = [-y, x];
  return { x: 50 + x, y: 50 + y };
}

// The still parts, printed once: tape, scale and cork with its flecks.
let print = null;
function ground() {
  if (print) return print;
  const k = 8, c = document.createElement('canvas'), cx = c.getContext('2d');
  c.width = c.height = SIDE * k; cx.setTransform(k, 0, 0, k, RIM * k, RIM * k);
  cx.fillStyle = PAPER; cx.strokeStyle = INK; cx.lineWidth = .9;
  cx.beginPath(); cx.roundRect(-RIM + .5, -RIM + .5, SIDE - 1, SIDE - 1, 10); cx.fill(); cx.stroke();
  cx.lineWidth = .45;
  for (let i = 0; i < 64; i++) {
    const a = rimAt(i / 64), vx = a.x - 50, vy = a.y - 50, side = Math.abs(vx) > Math.abs(vy), l = i % 4 ? 1.1 : 2;
    if (Math.min(Math.abs(vx), Math.abs(vy)) > 46) continue; // none in the round corners
    cx.beginPath();
    if (side) { const s = Math.sign(vx), e = 50 + s * (W / 2 + RIM - .8); cx.moveTo(e, a.y); cx.lineTo(e - s * l, a.y); }
    else { const s = Math.sign(vy), e = 50 + s * (W / 2 + RIM - .8); cx.moveTo(a.x, e); cx.lineTo(a.x, e - s * l); }
    cx.stroke();
  }
  cx.save(); cx.beginPath(); cx.roundRect(0, 0, W, W, 5); cx.fillStyle = CORK; cx.fill(); cx.clip();
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    cx.fillStyle = i % 3 ? LIGHT : DARK; cx.globalAlpha = .55;
    cx.beginPath(); cx.ellipse(rnd() * W, rnd() * W, .25 + rnd() * .8, .2 + rnd() * .35, rnd() * 3, 0, TAU); cx.fill();
  }
  cx.globalAlpha = 1; cx.restore();
  cx.lineWidth = .9; cx.beginPath(); cx.roundRect(0, 0, W, W, 5); cx.stroke();
  return print = c;
}

function path(cx, h, r) {
  cx.beginPath();
  const n = h.length;
  if (n === 1) { cx.arc(h[0].x, h[0].y, R + 1.6, 0, TAU); return; }
  for (let i = 0; i < n; i++) {
    const a = h[(i + n - 1) % n], b = h[i], c = h[(i + 1) % n];
    cx.arc(b.x, b.y, r, Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2, Math.atan2(c.y - b.y, c.x - b.x) - Math.PI / 2);
  }
  cx.closePath();
}
function band(cx, h, colour, who, { alpha = 1, w = 1.6, dash = false, fill = .25 } = {}) {
  if (!h.length) return;
  cx.save(); cx.lineJoin = 'round';
  if (h.length > 2) { cx.globalAlpha = alpha * fill; cx.fillStyle = colour; path(cx, h, .5); cx.fill(); }
  cx.globalAlpha = alpha;
  if (dash) cx.setLineDash([3, 2]);
  cx.strokeStyle = INK; cx.lineWidth = w + 1.3; path(cx, h, .5); cx.stroke();
  cx.strokeStyle = colour; cx.lineWidth = w; cx.stroke();
  // Player 2's band is stitched, player 1's has a plain shine, so colour is never the only cue.
  if (!dash) {
    cx.strokeStyle = PAPER; cx.lineWidth = w * .3; cx.globalAlpha = alpha * (who ? 1 : .6);
    if (who) cx.setLineDash([1.4, 1.6]);
    path(cx, h, who ? .5 : .9); cx.stroke();
  }
  cx.restore();
}
function star(cx, x, y, r, turn = 0) {
  cx.beginPath();
  for (let i = 0; i < 10; i++) { const a = turn + i * Math.PI / 5, q = i % 2 ? r * .58 : r; cx.lineTo(x + q * Math.sin(a), y - q * Math.cos(a)); }
  cx.closePath();
}
// A pin is a little head. mood: '' waits, 'held' has the band around it, 'caught' is trapped, 'free' flies off.
function pin(cx, p, s = 1, mood = '', at = null, blink = false, a = 1) {
  const r = 2.75 * s, x = p.x, y = p.y;
  cx.globalAlpha = a; cx.lineJoin = 'round';
  cx.fillStyle = SHADE; cx.beginPath(); cx.ellipse(x + .8 * s, y + 1.2 * s, r * 1.05, r, 0, 0, TAU); cx.fill();
  cx.fillStyle = p.joker ? '#f08aa5' : p.pearl ? PAPER : YELLOW; cx.strokeStyle = INK; cx.lineWidth = .6 * Math.max(.5, s);
  if (p.joker) star(cx, x, y, r * 1.45); else dot(cx, x, y, r);
  cx.fill(); cx.stroke();
  if (p.pearl) { cx.lineWidth = .4 * s; dot(cx, x, y, r * 1.38); cx.stroke(); }
  // the face
  let lx = 0, ly = 0;
  if (at) { const d = Math.hypot(at.x - x, at.y - y) || 1, k = Math.min(1, d / 12) * .5 * s; lx = (at.x - x) / d * k; ly = (at.y - y) / d * k; }
  cx.fillStyle = INK; cx.strokeStyle = INK; cx.lineWidth = .42 * s; cx.lineCap = 'round';
  const ex = .95 * s, ey = y - .35 * s + ly;
  for (const side of [-1, 1]) {
    if (blink || mood === 'free') { cx.beginPath(); cx.arc(x + side * ex + lx, ey + .15 * s, .42 * s, Math.PI, TAU); cx.stroke(); }
    else { cx.beginPath(); cx.ellipse(x + side * ex + lx, ey, .4 * s, (mood === 'caught' ? .7 : .52) * s, 0, 0, TAU); cx.fill(); }
  }
  cx.beginPath();
  if (mood === 'caught') { cx.ellipse(x + lx * .7, y + 1.25 * s + ly * .5, .45 * s, .55 * s, 0, 0, TAU); cx.fill(); }
  else if (mood === 'free') { cx.arc(x, y + .55 * s, .95 * s, 0, Math.PI); cx.fill(); }
  else if (mood === 'held') { cx.arc(x + lx * .7, y + .55 * s + ly * .5, .8 * s, .3, Math.PI - .3); cx.stroke(); }
  cx.lineCap = 'butt'; cx.globalAlpha = 1;
}
// The whole song, large, behind the pins: the picture of the chorus.
function chorus(cx, song, phase, who) {
  const ns = shapesOf(song), quiet = calm();
  cx.fillStyle = PAPER; cx.globalAlpha = .28; cx.beginPath(); cx.roundRect(.4, .4, W - .8, W - .8, 4.6); cx.fill();
  cx.lineJoin = 'round';
  ns.forEach((n, i) => {
    const pop = quiet ? 0 : Math.max(0, 1 - phase * n % 1 * 3), r = 46 - i * 36 / ns.length + pop * 1.8, a = quiet ? 0 : phase * TAU * (i % 2 ? -1 : 1);
    cx.beginPath();
    for (let k = 0; k < n; k++) cx.lineTo(50 + r * Math.sin(a + k / n * TAU), 50 - r * Math.cos(a + k / n * TAU));
    cx.closePath(); cx.fillStyle = i % 2 ? YELLOW : mine(who); cx.strokeStyle = mine(who); cx.lineWidth = 1.2;
    cx.globalAlpha = .1; cx.fill(); cx.globalAlpha = .3 + pop * .25; cx.stroke();
  });
  cx.globalAlpha = 1;
}
function tape(cx, song, phase, who, mult, left) {
  const c = mine(who);
  if (left != null) { // the chorus runs out along the tape
    const line = (colour, w) => { cx.strokeStyle = colour; cx.lineWidth = w; cx.beginPath(); for (let i = 0; i <= 300 * left; i++) { const p = rimAt(i / 300); cx.lineTo(p.x, p.y); } cx.stroke(); };
    cx.lineCap = 'round'; line(INK, 4.8); line(c, 3.4); cx.lineCap = 'butt'; return;
  }
  // the steady beat: four notes on the tape
  cx.fillStyle = INK;
  for (let i = 0; i < BEATS; i++) { const p = rimAt(i / BEATS), side = i % 2; cx.beginPath(); cx.roundRect(p.x - (side ? 2 : .8), p.y - (side ? .8 : 2), side ? 4 : 1.6, side ? 1.6 : 4, .8); cx.fill(); }
  const ms = moments(shapesOf(song));
  for (const m of ms) {
    const p = rimAt(m.at);
    let d = Math.abs(phase - m.at); d = Math.min(d, 1 - d);
    cx.strokeStyle = INK;
    if (m.n < 2) { cx.fillStyle = PAPER; cx.lineWidth = .5; dot(cx, p.x, p.y, 1); cx.fill(); cx.stroke(); continue; }
    const hot = mult >= m.n && d < .07;
    cx.fillStyle = hot ? YELLOW : c; cx.lineWidth = .8; dot(cx, p.x, p.y, 3 + (hot && !calm() ? .5 : 0)); cx.fill(); cx.stroke();
    cx.fillStyle = hot ? INK : PAPER; cx.font = font(4.6); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(m.n, p.x, p.y + .3);
  }
  const run = rimAt(phase);
  cx.strokeStyle = INK; cx.fillStyle = YELLOW; cx.lineWidth = .8; dot(cx, run.x, run.y, 2); cx.fill(); cx.stroke();
}
export function words(cx, text, x, y, size, max = 92) {
  cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = font(size); cx.lineJoin = 'round';
  cx.strokeStyle = INK; cx.lineWidth = size * .28; cx.strokeText(text, x, y, max);
  cx.fillStyle = PAPER; cx.fillText(text, x, y, max);
}

// s: { g, songs, phase, who, now, fx, born, grab, key, missed, playing, at }
export function draw(cx, s) {
  const { g, now, who } = s, quiet = calm();
  cx.clearRect(-RIM, -RIM, SIDE, SIDE);
  cx.drawImage(ground(), -RIM, -RIM, SIDE, SIDE);
  const mult = s.playing ? multNow(g) : 1, open = s.playing && g.chorus, beat = s.playing && onBeat(g);
  const pulse = s.playing && !quiet ? Math.max(0, 1 - (s.phase * BEATS % 1) * 3.5) : 0;
  tape(cx, s.songs[who], s.phase, who, mult, open ? Math.max(0, g.chorus.left / g.chorus.max) : null);
  cx.save();
  if (s.shake > 0 && !quiet) cx.translate(Math.sin(now / 14) * s.shake, Math.cos(now / 11) * s.shake);
  if (open || s.chorus) chorus(cx, s.songs[who], s.phase, who);
  const count = g.stand > 0 ? g.stand : g.mode === 'duel' && g.live && !g.over && g.clock < 5 ? g.clock : 0;
  if (count && s.playing) { cx.globalAlpha = .3; cx.fillStyle = INK; cx.font = font(62); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(Math.ceil(count), 50, 53); cx.globalAlpha = 1; }
  const c = look(g), colour = c.bad.length ? PAPER : mine(who);
  if (!g.over) g.next.forEach((p, i) => {
    if (g.mode === 'duel' && i >= Math.max(3, c.n)) return; // as many land as the band takes
    const near = g.mode === 'rush' && i === 0 && g.snaps ? 1 - Math.min(1, g.timer / interval(g)) : 0;
    cx.globalAlpha = .6 + .4 * near; cx.strokeStyle = INK; cx.lineWidth = .55;
    cx.setLineDash([1.2, 1.1]); dot(cx, p.x, p.y, R * (1.9 - .7 * near)); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = p.joker ? P1 : p.pearl ? PAPER : INK;
    if (p.joker) star(cx, p.x, p.y, 1.9); else dot(cx, p.x, p.y, p.pearl ? 1.1 : .55);
    cx.fill();
  });
  cx.globalAlpha = 1;
  let mid = null;
  if (g.sel.length) {
    const at = p => { const q = s.grab[p.id]; if (!q || quiet) return p; const e = ease((now - q.t) / 230); return { x: q.x + (p.x - q.x) * e, y: q.y + (p.y - q.y) * e }; };
    let h = c.h.map(at); if (h.length > 2) h = hull(h);
    mid = { x: h.reduce((a, p) => a + p.x, 0) / h.length, y: h.reduce((a, p) => a + p.y, 0) / h.length };
    // The ring closes in on the band and touches it exactly on the beat.
    if (c.ok && s.playing && !quiet) {
      const u = 1 - s.phase * BEATS % 1, k = 1 + .34 * u;
      cx.globalAlpha = .25 + .75 * (1 - u); cx.lineJoin = 'round';
      path(cx, h.map(p => ({ x: mid.x + (p.x - mid.x) * k, y: mid.y + (p.y - mid.y) * k })), .5);
      cx.strokeStyle = INK; cx.lineWidth = 1.7; cx.stroke(); cx.strokeStyle = PAPER; cx.lineWidth = .9; cx.stroke(); cx.globalAlpha = 1;
    }
    band(cx, h, colour, who, { w: c.ok && beat ? 2.6 : 1.6, dash: c.bad.length > 0, fill: c.ok && beat ? .5 : .25 });
  }
  if (s.missed) band(cx, s.missed, P1, 0, { w: 1.8, dash: true, fill: quiet ? .4 : .35 + .15 * Math.sin(now / 260) });
  for (const p of g.pins) {
    const b = quiet ? 1 : ease((now - (s.born[p.id] || 0)) / 260), on = g.sel.includes(p.id), bad = c.bad.includes(p.id);
    if (bad) { cx.strokeStyle = PAPER; cx.lineWidth = 1.1; dot(cx, p.x, p.y, R * 2 + (quiet ? 0 : .4 * Math.sin(now / 90))); cx.stroke(); }
    if (s.key === p.id) { cx.strokeStyle = INK; cx.lineWidth = 1; cx.fillStyle = '#fff6e066'; cx.beginPath(); cx.roundRect(p.x - 5, p.y - 5, 10, 10, 2); cx.fill(); cx.stroke(); }
    pin(cx, p, (on ? 1.14 : 1 + pulse * .07) * Math.max(.05, b), bad ? 'caught' : on || s.missed && s.missed.includes(p) ? 'held' : '', mid || s.at, !quiet && (now / 90 + p.id * 37) % 53 < 1.4);
  }
  for (const f of s.fx) {
    let k = (now - f.t) / f.d;
    if (f.hold && k < 0 && now >= f.t - f.hold) k = 0; // a big band freezes for a blink before it goes
    if (k < 0 || k > 1) continue;
    if (f.band && !quiet) {
      const z = Math.max(0, 1 - k * k * 1.02), w = Math.sin(k * 22) * (1 - k) * 1.6;
      band(cx, f.band.map((p, i) => ({ x: f.x + (p.x - f.x) * z + (i % 2 ? w : -w), y: f.y + (p.y - f.y) * z + (i % 2 ? -w : w) })), mine(f.who), f.who, { alpha: 1 - k * .3, w: k ? 1.6 : 2.8, fill: k ? .25 : .6 });
    }
    if (f.pin && !quiet) pin(cx, { pearl: f.pin.pearl, joker: f.pin.joker, x: f.pin.x + f.vx * k, y: f.pin.y + f.vy * k + 70 * k * k }, 1.1 - k * .4, 'free', null, false, Math.min(1, 2 - 2 * k));
    if (f.bit && !quiet) {
      cx.save(); cx.translate(f.x + f.vx * k, f.y + f.vy * k + 45 * k * k); cx.rotate(f.vx + k * 9); cx.globalAlpha = Math.min(1, 3 - 3 * k);
      cx.fillStyle = f.bit; cx.strokeStyle = INK; cx.lineWidth = .4; cx.beginPath(); cx.rect(-1.1, -.7, 2.2, 1.4); cx.fill(); cx.stroke(); cx.restore();
    }
    if (f.text) { cx.globalAlpha = Math.min(1, (1 - k) * 3); const pop = quiet ? 1 : .6 + .4 * ease(k * 6); words(cx, f.text, f.x, f.y - (quiet ? 0 : 8 * k), f.s * pop); cx.globalAlpha = 1; }
  }
  cx.restore();
}
