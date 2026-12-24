// Paints the board: yellow felt inside a tailor's tape. The tape is one bar of music.
import { W, R, look, hull, moments, shapesOf, interval, multNow } from './rules.js';

export const RIM = 7, SIDE = W + 2 * RIM;
const FONT = '900 %px "Arial Black",Roboto,system-ui,sans-serif';
const font = s => FONT.replace('%', s);
const still = matchMedia('(prefers-reduced-motion:reduce)');
export const calm = () => still.matches;
export const col = {};
export function colours() {
  const s = getComputedStyle(document.documentElement);
  for (const k of ['felt', 'stitch', 'ink', 'pin', 'band', 'band2', 'pearl', 'on', 'shade', 'tape', 'tapeink']) col[k] = s.getPropertyValue('--' + k).trim();
}
export const mine = who => who ? col.band2 : col.band;
const ease = t => { t = Math.min(1, Math.max(0, t)); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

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

function path(cx, h, r) {
  cx.beginPath();
  const n = h.length;
  if (n === 1) { cx.arc(h[0].x, h[0].y, R + .6, 0, 7); return; }
  for (let i = 0; i < n; i++) {
    const a = h[(i + n - 1) % n], b = h[i], c = h[(i + 1) % n];
    cx.arc(b.x, b.y, r, Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2, Math.atan2(c.y - b.y, c.x - b.x) - Math.PI / 2);
  }
  cx.closePath();
}
function band(cx, h, colour, who, alpha = 1, w = 1.5, dash) {
  if (!h.length) return;
  cx.save(); cx.lineJoin = 'round';
  if (h.length > 2) { cx.globalAlpha = alpha * .2; cx.fillStyle = colour; path(cx, h, .5); cx.fill(); }
  cx.globalAlpha = alpha * .8; cx.translate(.5, .9); cx.strokeStyle = col.shade; cx.lineWidth = w;
  path(cx, h, .5); if (dash) cx.setLineDash([2.6, 1.8]); cx.stroke();
  cx.translate(-.5, -.9); cx.globalAlpha = alpha; cx.strokeStyle = colour; cx.stroke();
  // Blue's band carries a stitched line, Pink's a plain shine, so colour is never the only cue.
  if (!dash) {
    cx.globalAlpha = alpha * (who ? .95 : .45); cx.strokeStyle = '#fff'; cx.lineWidth = w * (who ? .3 : .22);
    if (who) cx.setLineDash([1.4, 1.4]);
    path(cx, h, who ? .5 : .85); cx.stroke();
  }
  cx.restore();
}
function pin(cx, p, s = 1, a = 1) {
  const r = R * s;
  cx.globalAlpha = a;
  cx.fillStyle = col.shade; cx.beginPath(); cx.ellipse(p.x + .9 * s, p.y + 1.3 * s, r * 1.05, r * .95, .6, 0, 7); cx.fill();
  cx.fillStyle = p.joker ? col.band : p.pearl ? col.pearl : col.pin; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.fill();
  if (p.joker) { cx.fillStyle = col.on; star(cx, p.x, p.y, r * .8); cx.globalAlpha = 1; return; }
  if (p.pearl) { cx.strokeStyle = col.band; cx.lineWidth = .7; cx.stroke(); cx.fillStyle = col.band; cx.beginPath(); cx.arc(p.x, p.y, r * .34, 0, 7); cx.fill(); }
  cx.fillStyle = 'rgba(255,255,255,.5)'; cx.beginPath(); cx.ellipse(p.x - r * .36, p.y - r * .42, r * .3, r * .2, -.7, 0, 7); cx.fill();
  cx.globalAlpha = 1;
}
function star(cx, x, y, r, turn = 0) {
  cx.beginPath();
  for (let i = 0; i < 10; i++) { const a = turn + i * Math.PI / 5, q = i % 2 ? r * .45 : r; cx.lineTo(x + q * Math.sin(a), y - q * Math.cos(a)); }
  cx.closePath(); cx.fill();
}
// The whole song, large, behind the pins: the picture of the chorus.
function chorus(cx, song, phase, who) {
  const ns = shapesOf(song), quiet = calm();
  cx.fillStyle = cx.strokeStyle = mine(who); cx.lineWidth = 1.2; cx.lineJoin = 'round';
  cx.globalAlpha = .1; cx.beginPath(); cx.roundRect(0, 0, W, W, 5); cx.fill();
  ns.forEach((n, i) => {
    const pop = quiet ? 0 : Math.max(0, 1 - phase * n % 1 * 3), r = 46 - i * 36 / ns.length + pop * 1.6, a = quiet ? 0 : phase * Math.PI * 2 * (i % 2 ? -1 : 1);
    cx.beginPath();
    for (let k = 0; k < n; k++) cx.lineTo(50 + r * Math.sin(a + k / n * Math.PI * 2), 50 - r * Math.cos(a + k / n * Math.PI * 2));
    cx.closePath(); cx.globalAlpha = .07; cx.fill(); cx.globalAlpha = .2 + pop * .2; cx.stroke();
  });
  cx.globalAlpha = 1;
}
function tape(cx, song, phase, who, mult, left) {
  cx.fillStyle = col.tape; cx.beginPath(); cx.roundRect(-RIM + .3, -RIM + .3, SIDE - .6, SIDE - .6, 10); cx.fill();
  const ms = moments(shapesOf(song)), c = mine(who);
  cx.strokeStyle = col.tapeink; cx.lineWidth = .5;
  for (let i = 0; i < 48; i++) { // printed scale of the tape
    const a = rimAt(i / 48), vx = a.x - 50, vy = a.y - 50, h = Math.abs(vx) > Math.abs(vy), l = i % 4 ? 1 : 1.9;
    if (Math.min(Math.abs(vx), Math.abs(vy)) > 46) continue; // none in the round corners
    cx.globalAlpha = .3; cx.beginPath();
    if (h) { const s = Math.sign(vx), e = 50 + s * (W / 2 + RIM - .6); cx.moveTo(e, a.y); cx.lineTo(e - s * l, a.y); }
    else { const s = Math.sign(vy), e = 50 + s * (W / 2 + RIM - .6); cx.moveTo(a.x, e); cx.lineTo(a.x, e - s * l); }
    cx.stroke();
  }
  cx.globalAlpha = 1;
  if (left != null) { // the chorus runs out along the tape
    cx.strokeStyle = c; cx.lineWidth = 3.4; cx.lineCap = 'round'; cx.beginPath();
    for (let i = 0; i <= 300 * left; i++) { const p = rimAt(i / 300); cx.lineTo(p.x, p.y); }
    cx.stroke(); cx.lineCap = 'butt'; return;
  }
  const run = rimAt(phase);
  // tail of the runner
  if (ms.length) {
    cx.strokeStyle = c; cx.lineCap = 'round'; cx.lineWidth = 1.3; cx.globalAlpha = .55; cx.beginPath();
    for (let i = 0; i <= 8; i++) { const p = rimAt(phase - .05 * i / 8); i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); }
    cx.stroke(); cx.globalAlpha = 1; cx.lineCap = 'butt';
  }
  for (const m of ms) {
    const p = rimAt(m.at);
    let d = Math.abs(phase - m.at); d = Math.min(d, 1 - d);
    if (m.n < 2) { cx.fillStyle = col.tapeink; cx.globalAlpha = .6; cx.beginPath(); cx.arc(p.x, p.y, .8, 0, 7); cx.fill(); cx.globalAlpha = 1; continue; }
    const hot = mult >= m.n && d < .07, r = 2.7 + Math.min(4, m.n) * .16 + (hot && !calm() ? .5 : 0);
    cx.fillStyle = hot ? col.ink : c; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.fill();
    cx.fillStyle = hot ? col.felt : col.on; cx.font = font(4.1); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(m.n, p.x, p.y + .25);
  }
  if (ms.length) {
    cx.fillStyle = col.ink; cx.strokeStyle = col.tape; cx.lineWidth = .7;
    cx.beginPath(); cx.arc(run.x, run.y, 1.7, 0, 7); cx.fill(); cx.stroke();
  }
}

// s: { g, songs, phase, who, now, fx, born, grab, key, missed, playing }
export function draw(cx, s) {
  const { g, now, who } = s, quiet = calm();
  cx.clearRect(-RIM, -RIM, SIDE, SIDE);
  const mult = s.playing ? multNow(g) : 1;
  const open = s.playing && g.chorus;
  tape(cx, s.songs[who], s.phase, who, mult, open ? Math.max(0, g.chorus.left / g.chorus.max) : null);
  cx.save();
  if (s.shake > 0 && !quiet) cx.translate(Math.sin(now / 14) * s.shake, Math.cos(now / 11) * s.shake);
  cx.fillStyle = col.felt; cx.beginPath(); cx.roundRect(0, 0, W, W, 5); cx.fill();
  if (open || s.chorus) chorus(cx, s.songs[who], s.phase, who);
  // The stitching thickens while a moment is open: the whole board says "now".
  cx.strokeStyle = mult > 1 ? mine(who) : col.stitch; cx.lineWidth = mult > 1 ? 1.1 : .5;
  cx.setLineDash([2.4, 1.6]); cx.beginPath(); cx.roundRect(2, 2, W - 4, W - 4, 3.6); cx.stroke(); cx.setLineDash([]);
  const count = g.stand > 0 ? g.stand : g.mode === 'duel' && g.live && !g.over && g.clock < 5 ? g.clock : 0;
  if (count) {
    cx.globalAlpha = .22; cx.fillStyle = mine(who); cx.font = font(62); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(Math.ceil(count), 50, 53); cx.globalAlpha = 1;
  }
  const c = look(g), colour = c.bad.length ? col.ink : mine(who);
  if (!g.over) g.next.forEach((p, i) => {
    if (g.mode === 'duel' && i >= Math.max(3, c.n)) return; // as many land as the band takes
    const near = g.mode === 'rush' && i === 0 && g.snaps ? 1 - Math.min(1, g.timer / interval(g)) : 0;
    cx.globalAlpha = .45 + .4 * near; cx.strokeStyle = cx.fillStyle = p.pearl ? col.band : col.ink; cx.lineWidth = .45;
    cx.setLineDash([1, 1]); cx.beginPath(); cx.arc(p.x, p.y, R * (1.9 - .9 * near), 0, 7); cx.stroke(); cx.setLineDash([]);
    if (p.joker) { cx.fillStyle = col.band; star(cx, p.x, p.y, 1.7); } else { cx.beginPath(); cx.arc(p.x, p.y, .5, 0, 7); cx.fill(); }
  });
  cx.globalAlpha = 1;
  if (g.sel.length) {
    const at = p => { const q = s.grab[p.id]; if (!q || quiet) return p; const e = ease((now - q.t) / 230); return { x: q.x + (p.x - q.x) * e, y: q.y + (p.y - q.y) * e }; };
    let h = c.h.map(at); if (h.length > 2) h = hull(h);
    band(cx, h, colour, who, 1, c.ok && mult > 1 ? 2.3 : 1.5, c.bad.length > 0);
  }
  if (s.missed) band(cx, s.missed, col.band, 0, quiet ? 1 : .75 + .25 * Math.sin(now / 260), 1.5, true);
  for (const p of g.pins) {
    const b = quiet ? 1 : ease((now - (s.born[p.id] || 0)) / 260);
    pin(cx, p, (g.sel.includes(p.id) ? 1.12 : 1) * Math.max(.05, b));
    if (g.sel.length > 1 && c.h.includes(p) || s.missed && s.missed.includes(p)) { cx.strokeStyle = colour; cx.lineWidth = .9; cx.beginPath(); cx.arc(p.x, p.y, R * 1.12 + .7, 0, 7); cx.stroke(); }
    if (c.bad.includes(p.id)) { cx.strokeStyle = col.pearl; cx.lineWidth = 1; cx.beginPath(); cx.arc(p.x, p.y, R * 1.75 + (quiet ? 0 : .35 * Math.sin(now / 90)), 0, 7); cx.stroke(); }
    if (s.key === p.id) { cx.strokeStyle = col.ink; cx.lineWidth = .8; cx.strokeRect(p.x - 4.4, p.y - 4.4, 8.8, 8.8); }
  }
  for (const f of s.fx) {
    let k = (now - f.t) / f.d;
    if (f.hold && k < 0 && now >= f.t - f.hold) k = 0; // a big band freezes for a blink before it goes
    if (k < 0 || k > 1) continue;
    if (f.band && !quiet) {
      const z = Math.max(0, 1 - k * k * 1.02), w = Math.sin(k * 22) * (1 - k) * 1.6;
      band(cx, f.band.map((p, i) => ({ x: f.x + (p.x - f.x) * z + (i % 2 ? w : -w), y: f.y + (p.y - f.y) * z + (i % 2 ? -w : w) })), mine(f.who), f.who, 1 - k * .3);
    }
    if (f.pin && !quiet) pin(cx, { pearl: f.pin.pearl, x: f.pin.x + f.vx * k, y: f.pin.y + f.vy * k + 70 * k * k }, 1 - k * .4, 1 - k);
    if (f.text) {
      cx.globalAlpha = Math.min(1, (1 - k) * 2.5); cx.fillStyle = col.ink; cx.strokeStyle = col.felt; cx.lineWidth = 1.6; cx.lineJoin = 'round';
      cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = font(f.s);
      const y = f.y - (quiet ? 0 : 9 * k), max = 92;
      cx.strokeText(f.text, f.x, y, max); cx.fillText(f.text, f.x, y, max); cx.globalAlpha = 1;
    }
  }
  cx.restore();
}
