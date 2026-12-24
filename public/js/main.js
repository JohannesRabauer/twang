import { DT, CAP, DAILY, DUEL_TURNS, PAY, SHAPES, R, KINDS, need, look, finale, newGame, toggle, snap, step, check, inside, hull, bestBand, addLoop, shapesOf, multNow, barTime, cap9, moments, DUEL_CLOCK, turnOf } from './rules.js';
import { open, progress, unlocked, UNLOCK, GOALS } from './goals.js';
import { strings, pickLang } from './strings.js';
import * as audio from './audio.js';
import { draw, colours, calm, RIM, SIDE, col } from './draw.js';
import { load, save as store } from './store.js';

const $ = i => document.getElementById(i), all = q => document.querySelectorAll(q), body = document.body;
const cv = $('c'), cx = cv.getContext('2d');
const S = load(), save = () => store(S);
let lang = pickLang(S.lang, navigator.language);
const t = (k, ...a) => { const v = strings[lang][k]; return typeof v === 'function' ? v(...a) : v; };
const fmt = n => Math.round(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
const seed = () => (Math.random() * 2 ** 31) | 0;
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const buzz = n => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(n); } catch (e) { /* no motor */ } };
const pi2 = Math.PI * 2;

let G = null, demo = newGame('calm', 7), view = 'menu', first = 0;
let missed = null, fx = [], born = {}, grab = {}, note = '', noteT = 0, key = 0, keyAt = { x: 50, y: 50 }, shown = [0, 0];
let scale = 1, down = false, demoT = 0, plan = [], clock = 0, acc = 0, shake = 0, replay = null, lastPos = 0, taught = 0, aims = [], won = [], passed = false, shakeAt = 0;
const cur = () => view === 'menu' ? demo : G;

// ---- Building the page ----
const poly = (n, r = 13) => Array.from({ length: n }, (_, i) => `${(15 + r * Math.sin(i / n * pi2)).toFixed(2)},${(15 - r * Math.cos(i / n * pi2)).toFixed(2)}`).join(' ');
const slots = [0, 1].map(w => SHAPES.map(n => {
  const e = document.createElement('div');
  e.className = 'slot';
  e.innerHTML = `<svg viewBox="0 0 30 30" aria-hidden="true"><polygon points="${poly(n)}"/><circle cx="15" cy="7" r="2.2"/></svg><span></span>`;
  $('s' + w).append(e);
  return { n, e, svg: e.firstChild, pay: e.children[1], cls: 'slot' };
}));
$('rack').innerHTML = '<i></i>'.repeat(CAP);
const dots = [...$('rack').children];
{
  const L = [[[4, 6], [30, 6]], [[17, 6], [17, 40]], [[36, 6], [43, 40], [52, 18], [61, 40], [68, 6]], [[74, 40], [87, 6], [100, 40]], [[79, 28], [95, 28]], [[107, 40], [107, 6], [128, 40], [128, 6]], [[160, 11], [148, 6], [137, 14], [137, 32], [148, 40], [161, 33], [161, 23], [151, 23]]];
  $('logo').innerHTML = L.map(l => `<path d="M${l.join('L')}"/>`).join('') + L.flat().map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.3"/>`).join('');
}
const text = (id, v) => { const e = typeof id === 'string' ? $(id) : id; if (e.textContent !== v) e.textContent = v; };
function words() {
  document.documentElement.lang = lang;
  document.title = t('pageTitle');
  document.querySelector('meta[name=description]').content = t('description');
  all('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  all('.snd').forEach(b => { b.textContent = t(S.mute ? 'soundOff' : 'soundOn'); });
  cv.setAttribute('aria-label', t('boardLabel'));
  $('lang').innerHTML = lang === 'de' ? '<b>DE</b><i>EN</i>' : '<b>EN</b><i>DE</i>';
  $('lang').setAttribute('aria-label', t('langLabel'));
  slots.flat().forEach(s => { s.pay.textContent = fmt(PAY[s.n]); });
  [0, 1].forEach(w => text($('c' + w).children[0], t('p')[w]));
  menu(); sig = ''; if (view === 'over') result(); ui();
}

// ---- Layout ----
function size() {
  const b = $('wrap').getBoundingClientRect(), s = Math.max(120, Math.floor(Math.min(b.width, b.height))), d = Math.min(3, devicePixelRatio || 1);
  cv.style.width = cv.style.height = s + 'px';
  cv.width = cv.height = Math.round(s * d);
  scale = s / SIDE;
  cx.setTransform(scale * d, 0, 0, scale * d, RIM * scale * d, RIM * scale * d);
}
new ResizeObserver(size).observe($('wrap'));
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', colours);

// ---- Playing ----
function add(g, id) {
  const p = g.pins.find(q => q.id === id), h = look(g).h;
  let x = p.x, y = p.y, bd = 1e9;
  h.forEach((a, i) => { const b = h[(i + 1) % h.length], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.hypot(mx - p.x, my - p.y); if (d < bd) { bd = d; x = mx; y = my; } });
  toggle(g, id);
  grab[id] = { x, y, t: performance.now() };
}
function pick(id) {
  if (G.sel.includes(id)) { toggle(G, id); audio.pluck(110, 0, .1, .12, .9); }
  else {
    add(G, id);
    if (look(G).bad.length) audio.pluck(82, 0, .16, .16, .8); else audio.play(G.turn, audio.pitch(G.sel.length - 1), 0, .15, .3);
    buzz(6);
  }
  ui();
}
function boom(g, r, now, quiet) {
  const x = r.pins.reduce((a, p) => a + p.x, 0) / r.n, y = r.pins.reduce((a, p) => a + p.y, 0) / r.n;
  const hold = !quiet && !calm() && (r.mult > 1 || r.n > 4) ? 80 : 0;
  fx.push({ t: now + hold, hold, d: 300, band: r.pins, x, y, who: r.who });
  for (const p of r.pins) fx.push({ t: now + hold + 20, hold, d: 650, pin: p, vx: (p.x - x) * 1.1, vy: (p.y - y) * 1.1 - 34 });
  r.landed.forEach((p, i) => { born[p.id] = now + (r.began ? 250 + i * 45 : 60 + hold + Math.random() * 160); });
  if (quiet) return;
  const tx = Math.min(72, Math.max(28, x)), ty = Math.min(82, Math.max(20, y));
  fx.push({ t: now, d: 1200, text: '+' + fmt(r.pts), x: tx, y: ty, s: Math.min(14, 5 + r.n * 1.3) });
  let row = ty + 10;
  if (r.mult > 1) { fx.push({ t: now, d: 1200, text: '×' + r.mult, x: tx, y: row, s: 9 }); row += 8; }
  if (r.began) fx.push({ t: now + 250, d: 800, text: t('fxChorus'), x: 50, y: 50, s: 17 });
  else if (r.silenced) fx.push({ t: now, d: 1200, text: t('fxSilenced'), x: 50, y: Math.min(94, row), s: 5.5 });
  else if (r.perfect) fx.push({ t: now, d: 1200, text: t('fxPerfect'), x: tx, y: Math.min(94, row), s: 5.5 });
  shakeAt = now + hold;
  shake = r.began ? 3.5 : r.mult > 1 || r.n > 4 ? Math.min(3.5, Math.max(0, r.n - 4) * .7 + (r.mult - 1) * .5) : 0;
  fly(r.shape, r.who, x, y);
  if (r.extra) fly(r.extra, r.who, x, y, 200);
}
// The snapped band flies into its slot of the song.
function fly(shape, who, x, y, late = 0) {
  const slot = slots[who][shape - 3].svg;
  if (calm() || !slot.animate) return;
  const b = cv.getBoundingClientRect(), e = slot.getBoundingClientRect(), d = document.createElement('div');
  d.className = 'fly'; d.style.color = who ? col.band2 : col.band;
  d.innerHTML = `<svg viewBox="0 0 30 30"><polygon points="${poly(shape)}"/></svg>`;
  const x0 = b.left + (x + RIM) * scale, y0 = b.top + (y + RIM) * scale, x1 = e.left + e.width / 2, y1 = e.top + e.height / 2;
  body.append(d);
  const a = d.animate([{ transform: `translate(${x0}px,${y0}px) scale(1.4)`, opacity: .3 }, { transform: `translate(${(x0 + x1) / 2}px,${(y0 + y1) / 2 - 20}px) scale(1.2) rotate(200deg)`, opacity: 1 }, { transform: `translate(${x1}px,${y1}px) scale(.6) rotate(360deg)`, opacity: .8 }], { duration: 480, delay: 120 + late, easing: 'ease-in', fill: 'both' });
  a.onfinish = a.oncancel = () => d.remove();
}
function after(r, before) {
  const now = performance.now();
  grab = {};
  boom(G, r, now);
  const m = G.log[G.log.length - 1].notes;
  m.forEach((k, i) => audio.play(r.who, audio.pitch(k, 1) * (r.mult > 1 ? 2 : 1), i * .04, .14, .5));
  if (r.mult > 1) for (let i = 0; i < r.mult; i++) audio.play(r.who, audio.pitch(i * 2, 1), 0, .1, .9);
  audio.pluck(73, 0, .28, .3, 1.8);
  buzz(r.mult > 1 ? [15, 30, 25] : 15);
  if (G.mode !== 'duel') { S.shapes[r.shape] = (S.shapes[r.shape] || 0) + 1; save(); }
  if (r.mult > 1 && !r.chorus) taught++;
  if (r.began) rise();
  if (G.mode !== 'duel') { checkGoals(); if (!passed && S.best[G.mode] && G.scores[0] > S.best[G.mode]) { passed = true; fx.push({ t: now + 500, d: 1600, text: t('fxRecord'), x: 50, y: 16, s: 8 }); [4, 7, 9].forEach((n, i) => audio.pluck(audio.pitch(n, 2), .3 + i * .07, .12, .4)); } }
  if (G.mode === 'duel') {
    const p = t('p'), turn = G.turn === before ? t('hTurnAgain', p[G.turn]) : t('hTurn', p[G.turn]);
    say((r.silenced ? t('hSilenced', p[1 - r.who], r.shape) + ' ' : '') + turn, 3500);
    startFinale();
  } else if (r.began) say(t('hChorus', multNow(G), G.mode === 'rush' ? 0 : G.chorus.left), 9000);
  else if (r.ended) say(t('hVerse', need(G)), 5000);
  else if (G.chorus) say(t('hChorus', multNow(G), G.mode === 'rush' ? 0 : G.chorus.left), 9000);
  else if (r.joker && r.extra) say(t('hJoker', t('shape')[r.extra]), 3500);
  else if (r.mult > 1 && taught < 4) say(t('hBoost', r.mult), 4000);
  else if (G.verse < 2) say((G.snaps === 1 ? t('hLoop', r.shape) + ' ' : '') + t('hNeed', need(G) - shapesOf(G.songs[0]).length, t('shape')[lacks(G)]), 6000);
  else if (r.perfect) say(t('hPerfect'), 3000);
  if (G.over) finish(); else ui();
}
function startFinale() {
  if (!finale(G) || G.told || G.over) return;
  G.told = true; rise(); say(t('hFinale') + ' ' + t('hTurn', t('p')[G.turn]), 5000);
  fx.push({ t: performance.now() + 250, d: 1300, text: t('fxFinale'), x: 50, y: 50, s: 14 });
}
// The song swells into its chorus.
function rise() { for (let i = 0; i < 8; i++) audio.pluck(audio.pitch(i, 1), i * .05, .13, .4); audio.hat(.4, .2, .2); buzz([20, 40, 60]); }
function checkGoals() {
  for (const q of aims) if (!won.includes(q.id) && progress(q, G) >= q.n) {
    won.push(q.id); S.goals.push(q.id); save();
    fx.push({ t: performance.now() + 250, d: 1900, text: '★ ' + t('goal')[q.what](q.n, fmt), x: 50, y: 90, s: 6 });
    [5, 7, 9, 10].forEach((n, i) => audio.pluck(audio.pitch(n, 1), .2 + i * .09, .1, .5));
  }
}
function say(s, ms) { note = s; noteT = performance.now() + ms; }
function snapNow() {
  if (view !== 'play' || !G) return;
  const before = G.turn, r = snap(G);
  if (r) after(r, before); else audio.pluck(82, 0, .16, .16, .8);
}
function start(mode) {
  G = newGame(mode, mode === 'daily' ? today() : seed(), mode === 'duel' ? first : 0, mode === 'rush' || mode === 'calm' ? S.kind : 'classic');
  aims = mode === 'duel' ? [] : open(S.goals); won = []; passed = false;
  G.day = today();
  fx = []; missed = null; grab = {}; born = {}; shown = [0, 0]; note = ''; key = 0; keyAt = { x: 50, y: 50 }; replay = null; acc = 0; down = false; taught = 0;
  const now = performance.now();
  G.pins.forEach((p, i) => { born[p.id] = now + i * 28; });
  audio.wake(); audio.pluck(147, 0, .15); audio.pluck(220, .07, .15);
  if (mode === 'duel') say(`${t('hTurn', t('p')[G.turn])} ${matchMedia('(hover:hover)').matches ? t('duelKeys') : t('hStart')}`, 9000);
  setView('play'); cv.focus({ preventScroll: true });
}
let last = null; // what the result screen says, kept so a language switch can say it again
function finish() {
  const b = bestBand(G.pins), solo = G.mode !== 'duel', score = G.scores[0];
  missed = G.over === 'done' && solo ? null : hull(b);
  last = { n: b.length, old: 0, had: unlocked(S.goals.filter(i => !won.includes(i))).length };
  if (solo) S.runs++;
  if (solo) {
    last.old = G.mode === 'daily' ? (S.day.date === G.day ? S.day.score : 0) : S.best[G.mode];
    if (score > last.old) { if (G.mode === 'daily') S.day = { date: G.day, score }; else S.best[G.mode] = score; }
  } else {
    first = 1 - G.first;
    if (G.scores[0] !== G.scores[1]) S.wins[G.scores[1] > G.scores[0] ? 1 : 0]++;
  }
  save();
  if (G.over === 'done') [0, 2, 4, 6, 8].forEach((n, i) => audio.pluck(audio.pitch(n), i * .08, .15, .6)); else [196, 165, 131, 98].forEach((f, i) => audio.pluck(f, i * .12, .16, .5));
  setView('over'); result();
  setTimeout(() => { if (view === 'over') $('again').focus({ preventScroll: true }); }, 350);
}
function result() {
  const solo = G.mode !== 'duel', [a, b] = G.scores, on = w => G.log.filter(e => e.who === w && e.mult > 1).length;
  if (solo) {
    const best = G.log.reduce((m, e) => Math.max(m, e.mult), 1);
    text('final', fmt(a));
    text('best', a > last.old ? last.old ? t('newBest', fmt(last.old)) : t('firstBest') : t('offBest', fmt(last.old), fmt(last.old - a)));
    const why = G.over === 'done' ? t('whyDaily', G.perfect, DAILY) : last.n > 2 ? t('whyFull', last.n, fmt(PAY[cap9(last.n)])) : t('whyFullNone');
    const near = !G.chorus && need(G) - shapesOf(G.songs[0]).length === 1;
    text('why', why + ' ' + (near ? t('whyNear') : G.choruses ? t('whyChorus', G.choruses, best) : G.together ? t('songStat', G.together, G.snaps, best) : t('songNone')));
  } else {
    text('final', a === b ? t('draw') : t('win', t('p')[a > b ? 0 : 1]));
    text('best', t('duelScore', fmt(a), fmt(b)));
    text('why', t('whyDuel', on(0), on(1)));
  }
  goals();
  $('final').style.color = solo || a === b ? '' : `var(--band${b > a ? '2' : ''})`;
  text('again', t(solo ? 'again' : 'rematch'));
  text('copy', t('copy'));
  hearText();
}
// The three open goals, on the menu and under the result.
function goals() {
  const list = view === 'over' || won.length && G && G.over && view !== 'menu' ? aims : open(S.goals), fresh = view === 'menu' ? [] : unlocked(S.goals).slice(last ? last.had : 9);
  $('goals').hidden = view === 'menu' ? !S.runs : !!G && G.mode === 'duel';
  $('goals').innerHTML = list.map(q => {
    const hit = S.goals.includes(q.id), p = view !== 'menu' && !hit && ['chorus', 'perfect', 'inChorus', 'calmSnaps', 'dailyPerfect', 'rushTime'].includes(q.what) && q.n > 1 ? ` <em>${progress(q, G)}/${q.n}</em>` : '';
    return `<li class="${hit ? 'hit' : ''}"><i aria-hidden="true">${hit ? '★' : '☆'}</i><span>${hit ? `<span class="hide">${t('goalHit')} </span>` : ''}${t('goal')[q.what](q.n, fmt)}${p}</span></li>`;
  }).join('') + (fresh.length ? `<li class="hit"><i aria-hidden="true">+</i><span>${t('newBand', t('kind')[fresh[fresh.length - 1]])}</span></li>` : '') + (list.length ? '' : `<li>${t('goalsAll', GOALS.length)}</li>`);
}
function kinds() {
  const have = unlocked(S.goals);
  if (!have.includes(S.kind)) S.kind = 'classic';
  $('kinds').hidden = $('kindtext').hidden = !S.runs;
  $('kinds').innerHTML = KINDS.map(k => `<button class="small" role="radio" aria-checked="${k === S.kind}" ${have.includes(k) ? '' : 'disabled'} data-k="${k}">${have.includes(k) ? t('kind')[k] : `<span class="hide">${t('kind')[k]} </span>★ ${S.goals.length}/${UNLOCK[k]}`}</button>`).join('');
  text('kindtext', t('kindText')[S.kind]);
}
$('kinds').onclick = e => { const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; S.kind = b.dataset.k; save(); kinds(); audio.play(0, audio.pitch(KINDS.indexOf(S.kind) * 2)); $('kinds').querySelector(`[data-k=${S.kind}]`).focus(); };
const hearText = () => { $('hear').textContent = replay ? t('stop') : t(G && G.mode === 'duel' ? 'hearDuel' : 'hear'); $('hear').hidden = !G || !G.log.length; };

// ---- The song again: each snapped band joins, one per bar ----
function hear() {
  if (replay) { replay = null; hearText(); return; }
  if (!G || !G.log.length) return;
  audio.wake();
  replay = { songs: [{}, {}], log: G.log.slice(-24), i: 0, pos: 0 };
  addLoop(replay.songs, replay.log[replay.i++], G.mode === 'duel');
  hearText();
}
function stepReplay(dt) {
  const r = replay, was = Math.floor(r.pos);
  r.pos += dt / 1.9;
  if (Math.floor(r.pos) === was) return;
  if (r.i < r.log.length) addLoop(r.songs, r.log[r.i++], G.mode === 'duel');
  else if (r.pos >= r.log.length + 3) { replay = null; hearText(); }
}

// ---- Screens ----
function setView(v) {
  view = v; body.dataset.view = v; body.dataset.mode = v === 'menu' ? 'rush' : G.mode;
  if (v !== 'over') replay = null;
  if (v !== 'play') body.classList.remove('chorus');
  if (v === 'menu') { fx = []; missed = null; plan = []; demoT = 0; demo.sel = []; menu(); }
  sig = ''; ui(); size();
}
function menu() {
  goals(); kinds();
  $('tagline').hidden = !!S.runs;
  text('b-rush', S.best.rush ? t('best', fmt(S.best.rush)) : '');
  text('b-calm', S.best.calm ? t('best', fmt(S.best.calm)) : '');
  text('b-daily', S.day.date === today() ? t('todayBest', fmt(S.day.score)) : '');
  text('b-duel', S.wins[0] + S.wins[1] ? t('wins', S.wins[0], S.wins[1]) : '');
  $('shelf').hidden = !!S.runs && innerHeight < 800;
  $('resume').hidden = !(G && !G.over);
  const k = Object.keys(S.shapes).map(Number).filter(n => n > 4).sort();
  text('shelf', k.length ? t('shelf', k.map(n => t('shelfItem', fmt(S.shapes[n]), n)).join(', ')) : t('shelfEmpty'));
}
let sig = '';
const lacks = g => SHAPES.find(n => !g.songs[0][n]) || 9; // the easiest shape the song is missing
function hint(c) {
  const g = G, own = shapesOf(g.songs[g.turn]), top = g.kind === 'pearl' || g.chorus ? 0 : Math.max(0, ...moments(own).map(m => m.n)), noted = performance.now() < noteT && note;
  if (g.stand > 0) return t('hFull');
  if (c.bad.length) return t('hBad');
  if (noted) return note;
  if (g.mode === 'duel') {
    if (c.ok && !taught && top > 1) return t('hTogether', top);
    if (c.ok && g.snaps < 2) return t('hOk');
    if (finale(g)) return t('hFinale') + ' ' + t('hTurn', t('p')[g.turn]);
    if (g.snaps < 4) return t('hDuel');
    if (g.snaps < 9) return t('hSteal');
    return t('hTurn', t('p')[g.turn]);
  }
  if (g.chorus) return t('hChorus', multNow(g), g.mode === 'rush' ? 0 : g.chorus.left);
  if (c.ok && g.snaps < 2) return t('hOk');
  if (!g.snaps) return t('hStart');
  // One thing at a time: the numbered dots are explained once the first chorus is over.
  if (top > 1 && taught < 2 && (g.verse || g.snaps > 7)) return t('hTogether', g.kind === 'beat' ? top + 1 : top);
  if (g.snaps < 3) return t('hRings');
  if (g.pins.some(p => p.joker) && g.log.filter(e => e.joker).length < 2) return t('hStar');
  if (g.pins.some(p => p.pearl) && g.snaps < 20) return t('hPearl');
  const more = need(g) - own.length;
  return (g.mode === 'daily' ? t('hSnap', g.snaps + 1, DAILY) + ' ' : '') + (more < 3 || g.mode !== 'calm' ? t('hNeed', more, t('shape')[lacks(g)]) : t('hNext', g.next.length));
}
function ui() {
  if (view !== 'play' || !G) return;
  const c = look(G), n = G.pins.length, duel = G.mode === 'duel', soon = G.mode === 'calm' || G.mode === 'daily' ? G.next.length : 0;
  const mult = multNow(G), s = [n, soon, G.sel.join(), c.bad.length, G.snaps, G.turns, G.over, !!G.chorus, G.verse].join('|');
  if (s !== sig) {
    sig = s;
    body.dataset.turn = G.turn;
    const free = soon && c.ok ? c.n + c.caught.length : 0, now = n - free;
    dots.forEach((d, i) => { d.className = i < now ? 'on' : i < now + soon ? 'soon' : ''; });
    $('rack').className = 'play solo' + (now + soon >= CAP - 3 ? ' hot' : '');
    $('rack').setAttribute('aria-label', t('rackLabel', n));
    $('snap').disabled = !c.ok; $('clear').disabled = !G.sel.length;
    body.classList.toggle('chorus', !!G.chorus);
    text('mult', G.chorus ? t('chorusNow', mult) : t('chorusAt', shapesOf(G.songs[0]).length, need(G)) + (G.boost ? ` +${G.boost}` : ''));
    if (duel) [0, 1].forEach(w => {
      let left = 0; for (let k = G.turns; k < 2 * DUEL_TURNS; k++) if (turnOf(G, k) === w) left++;
      text($('c' + w).children[2], t('turnsLeft', left));
      $('c' + w).classList.toggle('now', w === G.turn); $('s' + w).classList.toggle('now', w === G.turn);
    });
  }
  const pts = c.ok ? PAY[cap9(c.n)] * mult * 2 ** c.h.filter(p => p.pearl).length * (finale(G) ? 2 : 1) : 0;
  const fresh = c.ok && !duel && !G.chorus && !G.songs[0][cap9(c.n)];
  text('snap', c.ok ? t('snapFor', fmt(pts)) + (mult > 1 ? ` (×${mult})` : '') + (fresh ? t('snapNew') : '') : t('snap'));
  $('snap').classList.toggle('hot', c.ok && mult > 1);
  if (duel) [0, 1].forEach(w => { $('c' + w).children[3].style.transform = `scaleX(${w === G.turn ? Math.max(0, G.clock / DUEL_CLOCK) : 0})`; });
  text('say', hint(c));
}
// Spin the shapes of the song: a corner passes the top on every beat.
function spin(songs, phase) {
  const c = view === 'play' ? look(G) : null, quiet = calm(), want = c && G.mode !== 'duel' && !G.chorus && G.verse < 2 && G.snaps ? lacks(G) : 0;
  slots.forEach((row, w) => row.forEach(s => {
    const l = songs[w][s.n], pickd = c && c.ok && w === G.turn && cap9(c.n) === s.n;
    const cls = 'slot' + (l ? ' on' : '') + (pickd ? ' pick' : '') + (want === s.n ? ' want' : '');
    if (cls !== s.cls) { s.e.className = s.cls = cls; }
    if (!l) { if (s.was) { s.svg.style.transform = ''; s.was = 0; } return; }
    s.was = 1;
    const beat = phase * s.n % 1, pop = quiet ? 0 : Math.max(0, 1 - beat * 3) * .18;
    s.svg.style.transform = `rotate(${quiet ? 0 : (phase * 360).toFixed(1)}deg) scale(${(1 + pop).toFixed(3)})`;
  }));
  const names = w => `${t(G && G.mode === 'duel' ? 'songOf' : 'songLabel', t('p')[w])}: ${shapesOf(songs[w]).map(n => t('shape')[n]).join(', ') || '–'}`;
  [0, 1].forEach(w => { const v = names(w); if ($('s' + w).getAttribute('aria-label') !== v) $('s' + w).setAttribute('aria-label', v); });
}

// ---- Input ----
const world = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / scale - RIM, y: (e.clientY - b.top) / scale - RIM }; };
const nearest = p => G.pins.reduce((a, q) => { const d = Math.hypot(q.x - p.x, q.y - p.y); return d < a.d ? { d, q } : a; }, { d: 1e9 });
cv.addEventListener('pointerdown', e => {
  if (view !== 'play' || e.button || !e.isPrimary) return;
  const p = world(e), n = nearest(p), c = look(G);
  key = 0;
  if (c.ok && inside(c.h, p)) {
    const mx = c.h.reduce((a, q) => a + q.x, 0) / c.n, my = c.h.reduce((a, q) => a + q.y, 0) / c.n;
    const room = Math.min(...c.h.map(q => Math.hypot(q.x - mx, q.y - my)));
    // Pins outside only win when hit directly, so a thin band can still be tapped.
    const corner = Math.min(...c.h.map(q => Math.hypot(q.x - p.x, q.y - p.y)));
    if (n.d > R * 1.2 && corner > Math.min(18 / scale, room * .6)) { snapNow(); return; }
  }
  if (n.d < Math.max(5, 24 / scale)) {
    const had = G.sel.includes(n.q.id);
    pick(n.q.id); down = !had;
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
  }
});
cv.addEventListener('pointermove', e => { if (!down || view !== 'play') return; const n = nearest(world(e)); if (n.d < 3.2 && !G.sel.includes(n.q.id)) pick(n.q.id); });
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { down = false; });
const clear = () => { if (G && G.sel.length) { G.sel = []; audio.pluck(98, 0, .12, .15, .9); ui(); } };
addEventListener('contextmenu', e => { e.preventDefault(); if (view === 'play') clear(); });
for (const k of ['gesturestart', 'dblclick']) addEventListener(k, e => e.preventDefault());
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || view !== 'play') return;
  const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON', d = DIR[e.code];
  if (d) {
    e.preventDefault(); cv.focus({ preventScroll: true });
    const a = G.pins.find(p => p.id === key);
    if (!a) { const q = nearest(keyAt).q; key = q.id; keyAt = q; return; }
    let b = null, bd = 1e9;
    for (const p of G.pins) {
      const f = (p.x - a.x) * d[0] + (p.y - a.y) * d[1], s = Math.abs((p.x - a.x) * d[1]) + Math.abs((p.y - a.y) * d[0]);
      if (p !== a && f > 0 && s <= f * 1.2 && f + s * 1.5 < bd) { bd = f + s * 1.5; b = p; }
    }
    if (b) { key = b.id; keyAt = b; }
  } else if (e.code === 'KeyQ' || e.code === 'Space' && !onButton) {
    e.preventDefault();
    if (e.repeat) return;
    if (!G.pins.some(p => p.id === key)) { const q = nearest(keyAt).q; key = q.id; keyAt = q; }
    else pick(key);
  } else if (e.code === 'KeyE' || e.key === 'Enter' && !onButton) { e.preventDefault(); if (!e.repeat) snapNow(); }
  else if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); clear(); }
});
for (const m of ['rush', 'calm', 'daily', 'duel']) $('m-' + m).onclick = () => start(m);
$('again').onclick = () => start(G.mode);
all('.quit').forEach(b => { b.onclick = () => setView('menu'); });
$('resume').onclick = () => { audio.wake(); setView('play'); cv.focus({ preventScroll: true }); };
$('hear').onclick = hear;
// The snap button reacts on press, not release, because the beat matters.
$('snap').addEventListener('pointerdown', e => { if (!e.button) { e.preventDefault(); snapNow(); } });
$('snap').onclick = e => { if (!e.detail) { snapNow(); if (view === 'play') cv.focus({ preventScroll: true }); } };
$('clear').onclick = clear;
all('.snd').forEach(b => { b.onclick = () => { S.mute = !S.mute; save(); audio.setMuted(S.mute); all('.snd').forEach(x => { x.textContent = t(S.mute ? 'soundOff' : 'soundOn'); }); audio.pluck(196); }; });
$('lang').onclick = () => { lang = lang === 'de' ? 'en' : 'de'; S.lang = lang; save(); words(); };
$('copy').onclick = async () => {
  const d = String(G.day), day = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`, duel = G.mode === 'duel';
  const out = `${t('shareTitle', t(G.mode) + (G.mode === 'daily' ? ' ' + day : ''), duel ? t('duelScore', fmt(G.scores[0]), fmt(G.scores[1])) : fmt(G.scores[0]))}\n${t('shareSong', G.log.slice(-40).map((e, i, l) => (e.chorus && !(i && l[i - 1].chorus) ? '(' : '') + e.n + (e.mult > 1 ? '×' + e.mult : '') + (e.chorus && !(l[i + 1] && l[i + 1].chorus) ? ')' : '')).join(' '))}\n${location.origin + location.pathname}`;
  try { await navigator.clipboard.writeText(out); text('copy', t('copied')); } catch (e) { text('copy', t('copyFail')); }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.sleep(); else { clock = 0; if (view !== 'menu') audio.wake(); } });

// ---- Main loop: fixed steps, so play is the same at 60 and 144 Hz. It stops while the tab is hidden. ----
function demoStep(now) {
  if (now < demoT) return;
  demoT = now + (plan.length ? 330 : 900);
  if (!demo.sel.length && !plan.length) {
    const h = hull(bestBand(demo.pins)), want = [4, 6, 3, 5][demo.snaps % 4];
    while (h.length > want) h.splice(demo.snaps % h.length, 1);
    plan = h.map(p => p.id);
    if (calm()) { plan.forEach(i => add(demo, i)); plan = []; demoT = Infinity; }
    return;
  }
  if (plan.length) { add(demo, plan.shift()); return; }
  if (demo.snaps > 1 && multNow(demo) < 2) { demoT = now; return; } // the demo waits for a moment too
  const r = snap(demo);
  if (r) boom(demo, r, now, true);
  if (!r || demo.over || demo.snaps > 40) demo = newGame('calm', seed());
}
function loop(now) {
  const dt = clock ? Math.min(.1, (now - clock) / 1e3) : 0;
  clock = now; if (now > shakeAt) shake = Math.max(0, shake - dt * 9);
  if (view === 'menu') demoStep(now);
  const g = cur();
  if (view !== 'over') {
    acc += dt;
    while (acc >= DT && view !== 'over') {
      acc -= DT;
      const stand = Math.ceil(g.stand), tick = Math.ceil(g.clock), before = g.turn;
      for (const e of step(g)) {
        if (e.land) { born[e.land.id] = now; audio.pluck(g.pins.length > 24 ? 196 : 131, 0, .05, .09, 1.4); if (g.stand > 0) { audio.pluck(65, 0, .3, .6); buzz(60); } }
        if (e.roll) { if (view === 'play') say(t('hRoll', e.roll), 2600); for (let i = 0; i < 16; i++) audio.hat(i * .1, .02 + i * .006, .05); buzz([10, 40, 10, 40, 10]); }
        if (e.ended) e.ended.forEach((p, i) => { born[p.id] = now + i * 40; });
        if (e.ended && view === 'play') { say(t('hVerse', need(g)), 5000); [7, 5, 3].forEach((n, i) => audio.pluck(audio.pitch(n), i * .08, .13, .4)); }
        if ('timeout' in e) {
          if (e.timeout) after(e.timeout, before);
          else audio.pluck(82, 0, .2, .4, .7);
          if (!g.over) say(t('hTimeout', t('p')[e.who]) + ' ' + t(g.turn === e.who ? 'hTurnAgain' : 'hTurn', t('p')[g.turn]), 3500);
          if (!g.over && view === 'play') startFinale();
        }
      }
      if (g.stand > 0 && Math.ceil(g.stand) < stand || view === 'play' && g.mode === 'duel' && g.live && g.clock < 4 && Math.ceil(g.clock) < tick) audio.pluck(262, 0, .12, .12);
      if (view === 'play' && g.mode === 'rush' && g.snaps && Math.floor(g.t) > Math.floor(g.t - DT)) checkGoals();
      if (g.over && view === 'play') finish();
    }
  }
  fx = fx.filter(f => now - f.t < f.d);
  let songs = g.songs, pos = g.bars + g.phase + acc / barTime(g), bar = barTime(g);
  if (view === 'over') {
    if (replay) stepReplay(dt);
    if (replay) { songs = replay.songs; pos = replay.pos; bar = 1.9; audio.song(songs, pos, bar, 1.5, !!replay.log[Math.min(replay.i, replay.log.length) - 1].chorus); }
    else { lastPos = (lastPos + dt / 2.5) % 1; pos = lastPos; } // the last song keeps turning, silently
  } else if (view === 'play') {
    audio.song(songs, pos, bar, 1, !!g.chorus);
    shown = shown.map((v, i) => { const d = G.scores[i] - v; return Math.abs(d) < 1 ? G.scores[i] : v + d * Math.min(1, dt * 12); });
    text('score', fmt(shown[0]));
    if (G.mode === 'duel') [0, 1].forEach(w => text($('c' + w).children[1], fmt(shown[w])));
    ui();
  }
  if (view !== 'menu') spin(songs, pos % 1);
  const w = view === 'over' && G.mode === 'duel' && G.scores[1] > G.scores[0] ? 1 : g.turn;
  draw(cx, { g, songs, phase: pos % 1, who: w, now, fx, born, grab, key: view === 'play' ? key : 0, missed: view === 'over' && !replay ? missed : null, shake: now > shakeAt ? shake : 0, chorus: !!replay && !!replay.log[Math.min(replay.i, replay.log.length) - 1].chorus, playing: view !== 'over' });
  requestAnimationFrame(loop);
}
globalThis.twang = { get game() { return G; } }; // for checks in the browser console
audio.setMuted(S.mute);
colours(); size(); words(); setView('menu');
requestAnimationFrame(loop);
