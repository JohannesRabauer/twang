import { DT, CAP, DAILY, DUEL_TURNS, SHAPES, R, KINDS, GROOVE, need, look, finale, newGame, toggle, snap, step, check, inside, hull, bestBand, addLoop, shapesOf, multNow, grooveNow, onBeat, worth, pick as choose, perkPool, barTime, cap9, moments, DUEL_CLOCK, turnOf } from './rules.js';
import { open as openGoals, progress, unlocked, UNLOCK, GOALS } from './goals.js';
import { strings } from './strings.js';
import * as audio from './audio.js';
import { draw, calm, mine, RIM, SIDE, P1, P2, PAPER, YELLOW } from './draw.js';
import { load, save as store, bestOf, setBest } from './store.js';
import { WORDS, ICONS, GAMES, getLang, setLang, getMuted, setMuted, openMoreGames } from './series.js';

const $ = i => document.getElementById(i), all = q => document.querySelectorAll(q), body = document.body;
const cv = $('c'), cx = cv.getContext('2d'), mini = $('mini'), mx = mini.getContext('2d');
const S = load(), save = () => store(S);
let lang = getLang(S.lang), muted = getMuted(S.mute);
const shared = k => k === 'helpTitle' ? WORDS[lang].help : WORDS[lang][k];
const t = (k, ...a) => { const v = strings[lang][k] ?? shared(k); return typeof v === 'function' ? v(...a) : v; };
const fmt = n => Math.round(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
const seed = () => (Math.random() * 2 ** 31) | 0;
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const buzz = n => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(n); } catch (e) { /* no motor */ } };
const player = w => t(w ? 'player2' : 'player1');
const pi2 = Math.PI * 2;

let G = null, demo = newGame('calm', 7), view = 'menu', card = '', back = '', first = 0;
let missed = null, fx = [], born = {}, grab = {}, note = '', noteT = 0, key = 0, keyAt = { x: 50, y: 50 }, shown = [0, 0];
let scale = 1, down = false, demoT = 0, plan = [], clock = 0, acc = 0, shake = 0, replay = null, lastPos = 0, aims = [], won = [], passed = false, shakeAt = 0, focus = null;
const cur = () => view === 'menu' ? demo : G;

// ---- Building the page ----
const poly = (n, r = 13) => Array.from({ length: n }, (_, i) => `${(15 + r * Math.sin(i / n * pi2)).toFixed(2)},${(15 - r * Math.cos(i / n * pi2)).toFixed(2)}`).join(' ');
const slots = [0, 1].map(w => SHAPES.map(n => {
  const e = document.createElement('div');
  e.className = 'slot';
  e.innerHTML = `<svg viewBox="0 0 30 30" aria-hidden="true"><polygon points="${poly(n)}"/><circle cx="15" cy="7.500" r="2.4"/></svg><span></span>`;
  $('s' + w).append(e);
  return { n, e, svg: e.firstChild, pay: e.children[1], cls: 'slot' };
}));
$('rack').innerHTML = '<i></i>'.repeat(CAP);
const pips = [...$('rack').children];
$('mark').innerHTML = GAMES.find(g => g.id === 'twang').art.replace(/^<svg[^>]*>|<\/svg>$/g, '');
$('pause').innerHTML = ICONS.pause;
[0, 1].forEach(w => { $('c' + w).children[2].innerHTML = '<s></s>'.repeat(DUEL_TURNS); });
// Small drawings for the help card: a band, the song, the beat, the special pins.
const head = (x, y, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="5.500" fill="${fill}"/>${extra}<path d="M${x - 2} ${y - .5}h.1M${x + 2} ${y - .5}h.1" stroke-width="2.400"/>`;
const pictures = [
  `<path d="M10 34L14 12L36 10L38 34z" fill="${P1}" fill-opacity=".3" stroke-width="7"/><path d="M10 34L14 12L36 10L38 34z" fill="none" stroke="${P1}" stroke-width="3"/>` + head(10, 34, YELLOW) + head(14, 12, YELLOW) + head(36, 10, YELLOW) + head(38, 34, YELLOW),
  `<path d="M13 8l9 15H4z" fill="${P1}"/><path d="M27 10h14v14H27z" fill="${P1}"/><path d="M24 28l9 6.500-3.500 10.500h-11L15 34.500z" fill="${P1}"/>`,
  `<path d="M16 30V16L32 15L33 31z" fill="${P1}"/><path d="M7 39V7L41 5L43 41z" fill="none" stroke-dasharray="5 4"/>`,
  head(13, 24, PAPER, `<circle cx="13" cy="24" r="8.500" fill="none" stroke-width="1.500"/>`) + `<path d="M35 12l3.500 7.500 8 1-6 5.500 1.500 8-7-4-7 4 1.500-8-6-5.500 8-1z" fill="#f08aa5"/><path d="M32.500 23.500h.1M37.500 23.500h.1" stroke-width="2.600"/>`,
];
const text = (id, v) => { const e = typeof id === 'string' ? $(id) : id; if (e.textContent !== v) e.textContent = v; };
function words() {
  document.documentElement.lang = lang;
  document.title = t('pageTitle');
  document.querySelector('meta[name=description]').content = t('description');
  all('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  sound();
  $('pause').setAttribute('aria-label', t('pause'));
  cv.setAttribute('aria-label', t('boardLabel'));
  $('lang').setAttribute('aria-label', t('langLabel'));
  $('kinds').setAttribute('aria-label', t('kindLabel'));
  all('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
  slots.flat().forEach(s => { s.pay.textContent = fmt(worth({ perks: {}, songs: [{}, {}], turn: 0 }, s.n, 0, true)); });
  [0, 1].forEach(w => { $('c' + w).children[0].innerHTML = ICONS['player' + (w + 1)] + `<span>${player(w)}</span>`; });
  $('helplist').innerHTML = t('help').map((h, i) => `<li><svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#2b1b33" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round">${pictures[i]}</g></svg><span>${h}</span></li>`).join('');
  menu(); sig = ''; ui();
}
function sound() { all('.snd').forEach(b => { b.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn; b.setAttribute('aria-label', t(muted ? 'soundOff' : 'soundOn')); }); }

// ---- Layout ----
function size() {
  const b = $('wrap').getBoundingClientRect(), s = Math.max(120, Math.floor(Math.min(b.width, b.height))), d = Math.min(3, devicePixelRatio || 1);
  cv.style.width = cv.style.height = s + 'px';
  cv.width = cv.height = Math.round(s * d);
  scale = s / SIDE;
  cx.setTransform(scale * d, 0, 0, scale * d, RIM * scale * d, RIM * scale * d);
}
new ResizeObserver(size).observe($('wrap'));

// ---- Playing ----
function add(g, id) {
  const p = g.pins.find(q => q.id === id), h = look(g).h;
  let x = p.x, y = p.y, bd = 1e9;
  h.forEach((a, i) => { const b = h[(i + 1) % h.length], ax = (a.x + b.x) / 2, ay = (a.y + b.y) / 2, d = Math.hypot(ax - p.x, ay - p.y); if (d < bd) { bd = d; x = ax; y = ay; } });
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
function confetti(x, y, n, now, colours = [P1, YELLOW, PAPER, P2]) {
  if (calm()) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * pi2, v = 18 + Math.random() * 34; fx.push({ t: now, d: 700 + Math.random() * 400, bit: colours[i % colours.length], x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 22 }); }
}
function boom(g, r, now, quiet) {
  const x = r.pins.reduce((a, p) => a + p.x, 0) / r.n, y = r.pins.reduce((a, p) => a + p.y, 0) / r.n;
  const hold = !quiet && !calm() && (r.beat || r.dot > 1 || r.n > 4) ? 80 : 0;
  fx.push({ t: now + hold, hold, d: 300, band: r.pins, x, y, who: r.who });
  for (const p of r.pins) fx.push({ t: now + hold + 20, hold, d: 750, pin: p, vx: (p.x - x) * 1.1, vy: (p.y - y) * 1.1 - 34 });
  r.landed.forEach((p, i) => { born[p.id] = now + (r.began ? 250 + i * 45 : 60 + hold + Math.random() * 160); });
  if (quiet) return;
  if (r.beat) confetti(x, y, 5 + r.groove * 4, now + hold);
  const tx = r.began ? 50 : Math.min(70, Math.max(30, x)), ty = r.began ? 72 : Math.min(76, Math.max(18, y)); // the chorus needs the middle
  fx.push({ t: now + hold, d: 1100, text: '+' + fmt(r.pts), x: tx, y: ty, s: Math.min(14, 6 + r.n * 1.2) });
  const row = Math.min(90, ty + 11);
  if (r.silenced) fx.push({ t: now, d: 1200, text: t('fxSilenced'), x: 50, y: row, s: 7 });
  else if (r.beat) fx.push({ t: now + hold, d: 1100, text: `${t('fxBeat')} ×${1 + r.groove}`, x: tx, y: row, s: 6.5 });
  else if (r.dot > 1 && !r.chorus) fx.push({ t: now + hold, d: 1100, text: '×' + r.dot, x: tx, y: row, s: 8 });
  else if (r.perfect) fx.push({ t: now, d: 1100, text: t('fxPerfect'), x: tx, y: row, s: 6.5 });
  if (r.began) { fx.push({ t: now + 250, d: 850, text: t('fxChorus'), x: 50, y: 50, s: 17 }); confetti(50, 50, 26, now + 250); }
  shakeAt = now + hold;
  shake = r.began ? 3.5 : r.beat || r.n > 4 ? Math.min(3.5, Math.max(0, r.n - 4) * .7 + r.groove * .6) : 0;
  fly(r.shape, r.who, x, y);
  if (r.extra) fly(r.extra, r.who, x, y, 200);
}
// The snapped band flies into its slot of the song.
function fly(shape, who, x, y, late = 0) {
  const slot = slots[who][shape - 3].svg;
  if (calm() || !slot.animate) return;
  const b = cv.getBoundingClientRect(), e = slot.getBoundingClientRect(), d = document.createElement('div');
  d.className = 'fly'; d.style.color = mine(who);
  d.innerHTML = `<svg viewBox="0 0 30 30"><polygon points="${poly(shape)}"/></svg>`;
  const x0 = b.left + (x + RIM) * scale, y0 = b.top + (y + RIM) * scale, x1 = e.left + e.width / 2, y1 = e.top + e.height / 2;
  body.append(d);
  const a = d.animate([{ transform: `translate(${x0}px,${y0}px) scale(1.4)`, opacity: .3 }, { transform: `translate(${(x0 + x1) / 2}px,${(y0 + y1) / 2 - 20}px) scale(1.2) rotate(200deg)`, opacity: 1 }, { transform: `translate(${x1}px,${y1}px) scale(.6) rotate(360deg)`, opacity: .8 }], { duration: 480, delay: 120 + late, easing: 'ease-in', fill: 'both' });
  a.onfinish = a.oncancel = () => d.remove();
}
// Which hints the player has already understood.
const knows = { beat: 0, dot: 0 };
function after(r, before) {
  const now = performance.now();
  grab = {};
  boom(G, r, now);
  const m = G.log[G.log.length - 1].notes;
  m.forEach((k, i) => audio.play(r.who, audio.pitch(k, 1) * (r.beat ? 2 : 1), i * .04, .14, .5));
  if (r.beat) { for (let i = 0; i <= r.groove; i++) audio.play(r.who, audio.pitch(i * 2, 1), 0, .1, .9); audio.hat(0, .16, .16); }
  audio.pluck(73, 0, .28, .3, 1.8);
  buzz(r.beat ? [15, 30, 25] : 15);
  if (r.beat) knows.beat++;
  if (r.dot > 1 && !r.chorus) knows.dot++;
  if (r.began) rise();
  const solo = G.mode !== 'duel';
  if (solo) {
    S.shapes[r.shape] = (S.shapes[r.shape] || 0) + 1; save();
    checkGoals();
    const old = record();
    if (!passed && old && G.scores[0] > old) { passed = true; fx.push({ t: now + 500, d: 1600, text: t('fxRecord'), x: 50, y: 16, s: 9 }); confetti(50, 20, 20, now + 500); [4, 7, 9].forEach((n, i) => audio.pluck(audio.pitch(n, 2), .3 + i * .07, .12, .4)); }
  }
  const lacking = need(G) - shapesOf(G.songs[0]).length, left = () => t('hChorus', multNow(G), G.mode === 'rush' ? 0 : G.chorus.left);
  if (!solo) {
    say((r.silenced ? t('hSilenced', player(1 - r.who), t('shape')[r.shape]) + ' ' : '') + t(G.turn === before ? 'hTurnAgain' : 'hTurn', player(G.turn)), 3500);
    startFinale();
  } else if (r.began || G.chorus) say(left(), 9000);
  else if (r.ended) say(t('hVerse', need(G)), 5000);
  else if (r.joker && r.extra) say(t('hJoker', t('shape')[r.extra]), 3500);
  else if (r.beat && knows.beat < 4 && G.snaps > 2) say(t('hHit', Math.min(GROOVE, r.groove + 1) + 1), 4000);
  else if (G.snaps === 1 && !G.verse) say(t('hLoop', r.shape), 2600);
  else if (G.verse < 2 && G.snaps % 2 === 0) say(t('hNeed', lacking, t('shape')[lacks(G)]), 5000);
  else if (r.perfect) say(t('hPerfect'), 2500);
  if (G.over) finish(); else if (G.offer) offer(); else ui();
}
function startFinale() {
  if (!finale(G) || G.told || G.over) return;
  G.told = true; rise(); say(t('hFinale') + ' ' + t('hTurn', player(G.turn)), 5000);
  fx.push({ t: performance.now() + 250, d: 1300, text: t('fxFinale'), x: 50, y: 50, s: 15 });
  confetti(50, 50, 20, performance.now() + 250);
}
// The song swells into its chorus.
function rise() { for (let i = 0; i < 8; i++) audio.pluck(audio.pitch(i, 1), i * .05, .13, .4); audio.hat(.4, .2, .2); buzz([20, 40, 60]); }
const goalText = q => t('goal')[q.what](q.n, fmt);
function checkGoals() {
  for (const q of aims) if (!won.includes(q.id) && progress(q, G) >= q.n) {
    won.push(q.id); S.goals.push(q.id); save();
    fx.push({ t: performance.now() + 250, d: 1900, text: '★ ' + goalText(q), x: 50, y: 91, s: 6 });
    [5, 7, 9, 10].forEach((n, i) => audio.pluck(audio.pitch(n, 1), .2 + i * .09, .1, .5));
  }
}
function say(s, ms) { note = s; noteT = performance.now() + ms; }
function snapNow() {
  if (view !== 'play' || card || !G) return;
  const before = G.turn, r = snap(G);
  if (r) after(r, before); else audio.pluck(82, 0, .16, .16, .8);
}
const record = () => G.mode === 'daily' ? (S.day.date === G.day ? S.day.score : 0) : bestOf(S, G.mode, G.kind);
function start(mode) {
  G = newGame(mode, mode === 'daily' ? today() : seed(), mode === 'duel' ? first : 0, mode === 'rush' || mode === 'calm' ? S.kind : 'classic');
  // Extras between verses come once the player knows the chorus. The daily run offers everyone the same ones.
  if (mode !== 'duel' && S.goals.includes('chorus1')) G.pool = perkPool(mode === 'daily' ? 0 : S.goals.length);
  aims = mode === 'duel' ? [] : openGoals(S.goals); won = []; passed = false;
  G.day = today();
  fx = []; missed = null; grab = {}; born = {}; shown = [0, 0]; note = ''; key = 0; keyAt = { x: 50, y: 50 }; focus = null; replay = null; acc = 0; down = false;
  const now = performance.now();
  G.pins.forEach((p, i) => { born[p.id] = now + i * 28; });
  audio.wake(); audio.pluck(147, 0, .15); audio.pluck(220, .07, .15);
  if (mode === 'duel') say(`${t('hTurn', player(G.turn))} ${matchMedia('(hover:hover)').matches ? t('duelKeys') : t('hStart')}`, 9000);
  setView('play'); show(''); cv.focus({ preventScroll: true });
}
let last = null; // what the result card says, kept so a language switch can say it again
function finish() {
  const b = bestBand(G.pins), solo = G.mode !== 'duel', score = G.scores[0];
  missed = G.over === 'done' ? null : hull(b);
  const before = S.goals.length - won.length;
  last = { n: b.length, old: 0, had: unlocked(S.goals.slice(0, before)).length, extras: perkPool(before).length };
  if (solo) {
    S.runs++;
    last.old = record();
    if (score > last.old) { if (G.mode === 'daily') S.day = { date: G.day, score }; else setBest(S, G.mode, G.kind, score); }
  } else {
    first = 1 - G.first;
    if (G.scores[0] !== G.scores[1]) S.wins[G.scores[1] > G.scores[0] ? 1 : 0]++;
  }
  save();
  if (G.over === 'done') [0, 2, 4, 6, 8].forEach((n, i) => audio.pluck(audio.pitch(n), i * .08, .15, .6)); else [196, 165, 131, 98].forEach((f, i) => audio.pluck(f, i * .12, .16, .5));
  setView('over'); show('over');
}
const li = (cls, label, right = '') => `<li class="${cls}"><span>${cls === 'done' ? `<span class="hide">${t('goalHit')} </span>` : ''}${label}</span>${right ? `<em>${right}</em>` : ''}</li>`;
const counted = ['chorus', 'streak', 'picks', 'perfect', 'inChorus', 'calmSnaps', 'dailyPerfect', 'rushTime'];
function result() {
  const solo = G.mode !== 'duel', [a, b] = G.scores, beats = w => G.log.filter(e => e.who === w && e.beat).length;
  $('final').classList.toggle('words', !solo);
  $('final').style.color = solo || a === b ? '' : `var(--gs-p${b > a ? 2 : 1})`;
  const fresh = solo && a > last.old && last.old > 0;
  $('isnew').hidden = !fresh;
  text('hear', t(replay ? 'stop' : solo ? 'hear' : 'hearDuel'));
  $('hear').hidden = !G.log.length;
  text('copy', t('copy'));
  if (!solo) {
    text('what', t('duelScore', fmt(a), fmt(b)));
    text('final', a === b ? t('draw') : t('win', player(a > b ? 0 : 1)));
    text('best', t('wins', S.wins[0], S.wins[1]));
    text('why', t('whyDuel', beats(0), beats(1)));
    $('overgoals').innerHTML = ''; $('overgoals').hidden = true;
    return;
  }
  text('what', t(G.over === 'done' ? 'whatDaily' : 'whatFull'));
  text('final', fmt(a));
  text('best', a > last.old ? last.old ? t('bestWas', fmt(last.old)) : t('firstBest') : last.old - a < last.old / 2 ? t('offBest', fmt(last.old), fmt(last.old - a)) : t('bestIs', fmt(last.old)));
  const near = !G.chorus && need(G) - shapesOf(G.songs[0]).length === 1;
  text('why', (G.over === 'done' ? t('dailyPerfect', G.perfect, DAILY) : last.n > 2 ? t('missed', t('shape')[cap9(last.n)], fmt(worth({ ...G, sel: [] }, last.n, 0, true))) : '') + ' ' + (near && G.over !== 'done' ? t('whyNear') : t('inTime', beats(0), G.snaps)));
  const bands = unlocked(S.goals).slice(last.had), extras = perkPool(S.goals.length).slice(last.extras);
  $('overgoals').hidden = false;
  $('overgoals').innerHTML = aims.map(q => S.goals.includes(q.id) ? li('done', goalText(q)) : li('', goalText(q), counted.includes(q.what) && q.n > 1 ? `${progress(q, G)}/${q.n}` : '')).join('')
    + bands.map(k => li('plus', t('newBand', t('kind')[k]))).join('') + extras.map(k => li('plus', t('newPerk', t('perk')[k][0]))).join('');
}
function goals() {
  const done = S.goals.filter(i => GOALS.some(q => q.id === i)).length, list = openGoals(S.goals);
  text('goalcount', t('goalsDone', done, GOALS.length));
  $('goallist').innerHTML = list.map(q => li('', goalText(q))).join('') || li('done', t('goalsAll', GOALS.length));
  const band = KINDS.find(k => UNLOCK[k] > done), perk = [5, 10, 15].find(n => n > done);
  const next = [band && t('nextBand', UNLOCK[band] - done, t('kind')[band]), perk && t('nextPerk', perk - done)].filter(Boolean);
  $('nextup').hidden = !next.length; $('nextup').innerHTML = next.map(n => `<span>${n}.</span>`).join('<br>');
}
function kinds() {
  const have = unlocked(S.goals);
  if (!have.includes(S.kind)) S.kind = 'classic';
  // The choice shows up when there is one.
  $('kinds').hidden = $('kindtext').hidden = have.length < 2;
  $('kinds').innerHTML = have.map(k => `<button class="gs-btn" type="button" role="radio" aria-checked="${k === S.kind}" data-k="${k}">${t('kind')[k]}</button>`).join('');
  text('kindtext', t('kindText')[S.kind]);
}
$('kinds').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; S.kind = b.dataset.k; save(); menu(); audio.wake(); audio.play(0, audio.pitch(KINDS.indexOf(S.kind) * 2)); $('kinds').querySelector(`[data-k=${S.kind}]`).focus(); };
function menu() {
  kinds();
  const a = bestOf(S, 'rush', S.kind), b = bestOf(S, 'calm', S.kind), day = S.day.date === today() ? S.day.score : 0;
  const line = [a && b ? t('records', fmt(a), fmt(b)) : a || b ? t(a ? 'bestIs' : 'calm') + (a ? '' : ' ' + fmt(b)) : '', day ? t('today', fmt(day)) : ''].filter(Boolean).join(' · ');
  $('records').hidden = !line; text('records', line);
  if (card === 'goals') goals();
  if (card === 'over') result();
}
// Two extras to choose from. The game stands still meanwhile.
function offer() {
  $('picks').innerHTML = G.offer.map(k => `<button class="gs-btn" type="button" data-p="${k}"><b>${t('perk')[k][0]}</b><span>${t('perk')[k][1]}</span></button>`).join('');
  show('offer');
}
$('picks').onclick = e => {
  const b = e.target.closest('[data-p]');
  if (!b || !choose(G, b.dataset.p)) return;
  [2, 4, 7].forEach((n, i) => audio.pluck(audio.pitch(n), i * .06, .13, .4)); audio.hat(.12, .12, .15);
  sig = ''; show(''); ui(); cv.focus({ preventScroll: true });
};

// ---- The song again: each snapped band joins, one per bar ----
function hear() {
  if (replay) { replay = null; text('hear', t(G.mode === 'duel' ? 'hearDuel' : 'hear')); return; }
  if (!G || !G.log.length) return;
  audio.wake();
  replay = { songs: [{}, {}], log: G.log.slice(-24), i: 0, pos: 0 };
  addLoop(replay.songs, replay.log[replay.i++], G.mode === 'duel');
  text('hear', t('stop'));
}
function stepReplay(dt) {
  const r = replay, was = Math.floor(r.pos);
  r.pos += dt / 1.9;
  if (Math.floor(r.pos) === was) return;
  if (r.i < r.log.length) addLoop(r.songs, r.log[r.i++], G.mode === 'duel');
  else if (r.pos >= r.log.length + 3) hear();
}
const replayed = () => replay.log[Math.min(replay.i, replay.log.length) - 1];

// ---- Screens ----
function setView(v) {
  view = v; body.dataset.view = v; body.dataset.mode = v === 'menu' ? 'rush' : G.mode;
  if (v !== 'over') replay = null;
  if (v !== 'play') body.classList.remove('chorus');
  if (v === 'menu') { fx = []; missed = null; plan = []; demoT = 0; demo.sel = []; }
  sig = ''; ui();
}
function show(id) {
  if (id && id !== card) back = card;
  card = id; down = false;
  all('[data-card]').forEach(c => c.classList.toggle('open', c.id === id));
  if (id === 'menu') menu();
  if (id === 'goals') goals();
  if (id === 'over') result();
  if (id === 'paused') { const p = Object.keys(G.perks); $('active').hidden = !p.length; text('active', t('active', p.map(k => t('perk')[k][0]).join(', '))); }
  if (id) { $(id).scrollTop = 0; const b = $(id).querySelector('.main') || $(id).querySelector('button'); b.focus({ preventScroll: true }); }
}
function pause() { if (view === 'play' && !card) { show('paused'); audio.pluck(196, 0, .1, .2); } }
function resume() { clock = 0; acc = 0; show(''); audio.wake(); cv.focus({ preventScroll: true }); }
let sig = '';
const lacks = g => SHAPES.find(n => !g.songs[0][n]) || 9; // the easiest shape the song is missing
function hint(c) {
  const g = G, own = shapesOf(g.songs[g.turn]), top = g.kind === 'pearl' || g.chorus ? 0 : Math.max(0, ...moments(own).map(m => m.n)), noted = performance.now() < noteT && note;
  if (g.stand > 0) return t('hFull');
  if (c.bad.length) return t('hBad');
  // One thing at a time: first the band, then the beat, then the chorus, the numbers last.
  if (c.ok && g.snaps < 1) return t('hOk');
  if (c.ok && g.snaps > 1 && knows.beat < 2 && !g.chorus) return t('hBeat');
  if (noted) return note;
  const number = top > 1 && knows.dot < 2 && t('hTogether', g.kind === 'beat' ? top + 1 : top);
  if (g.mode === 'duel') {
    if (finale(g)) return t('hFinale') + ' ' + t('hTurn', player(g.turn));
    if (g.snaps < 4) return t('hDuel');
    if (g.snaps < 9) return number || t('hSteal');
    return t('hTurn', player(g.turn));
  }
  if (g.chorus) return t('hChorus', multNow(g), g.mode === 'rush' ? 0 : g.chorus.left);
  if (!g.snaps) return t('hStart');
  if (number && g.verse) return number;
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
    pips.forEach((d, i) => { d.className = i < now ? 'on' : i < now + soon ? 'soon' : ''; });
    $('rack').className = 'solo' + (now + soon >= CAP - 3 ? ' hot' : '');
    $('rack').setAttribute('aria-label', t('rackLabel', n));
    $('snap').disabled = !c.ok; $('clear').disabled = !G.sel.length;
    body.classList.toggle('chorus', !!G.chorus);
    text('mult', G.chorus ? t('chorusNow', mult) : t('chorusAt', shapesOf(G.songs[0]).length, need(G)));
    const step = G.groove[G.turn];
    text('groove', t('groove', step)); $('groove').className = 'step' + step;
    if (duel) [0, 1].forEach(w => {
      let left = 0; for (let k = G.turns; k < 2 * DUEL_TURNS; k++) if (turnOf(G, k) === w) left++;
      const e = $('c' + w).children[2]; [...e.children].forEach((d, i) => { d.className = i < left ? 'on' : ''; }); e.setAttribute('aria-label', t('turnsLeft', left));
      $('c' + w).classList.toggle('now', w === G.turn); $('s' + w).classList.toggle('now', w === G.turn);
    });
  }
  text('snap', c.ok ? t('snapFor', fmt(worth(G, c.n, c.h.filter(p => p.pearl).length))) : t('snap'));
  $('snap').classList.toggle('hot', c.ok && onBeat(G));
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
  const names = w => `${t(G && G.mode === 'duel' ? 'songOf' : 'songLabel', player(w))}: ${shapesOf(songs[w]).map(n => t('shape')[n]).join(', ') || t('songNone')}`;
  [0, 1].forEach(w => { const v = names(w); if ($('s' + w).getAttribute('aria-label') !== v) $('s' + w).setAttribute('aria-label', v); });
}

// ---- Input ----
const world = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / scale - RIM, y: (e.clientY - b.top) / scale - RIM }; };
const nearest = p => G.pins.reduce((a, q) => { const d = Math.hypot(q.x - p.x, q.y - p.y); return d < a.d ? { d, q } : a; }, { d: 1e9 });
cv.addEventListener('pointerdown', e => {
  if (view !== 'play' || card || e.button || !e.isPrimary) return;
  const p = world(e), n = nearest(p), c = look(G);
  key = 0; focus = p;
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
cv.addEventListener('pointermove', e => { if (view === 'play') focus = world(e); if (!down || view !== 'play' || card) return; const n = nearest(world(e)); if (n.d < 3.2 && !G.sel.includes(n.q.id)) pick(n.q.id); });
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { down = false; });
const clear = () => { if (G && G.sel.length) { G.sel = []; audio.pluck(98, 0, .12, .15, .9); ui(); } };
addEventListener('contextmenu', e => { e.preventDefault(); if (view === 'play' && !card) clear(); });
for (const k of ['gesturestart', 'dblclick']) addEventListener(k, e => e.preventDefault());
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (card) {
    if (e.key === 'Escape' || e.code === 'KeyP') { if (card === 'paused') resume(); else if (card === 'goals' || card === 'help') show(back || 'menu'); else return; e.preventDefault(); }
    return;
  }
  if (view !== 'play') return;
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
  else if (e.code === 'KeyP' || e.key === 'Escape' && !G.sel.length) { e.preventDefault(); pause(); }
  else if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); clear(); }
});
for (const m of ['rush', 'calm', 'daily', 'duel']) $('m-' + m).onclick = () => start(m);
all('.again').forEach(b => { b.onclick = () => start(G.mode); });
all('.quit').forEach(b => { b.onclick = () => { setView('menu'); show('menu'); }; });
all('.back').forEach(b => { b.onclick = () => show('menu'); });
$('o-goals').onclick = () => show('goals');
$('o-help').onclick = () => show('help');
$('more').onclick = () => openMoreGames('twang', lang);
$('pause').onclick = pause;
$('resume').onclick = resume;
$('hear').onclick = hear;
// The snap button reacts on press, not release, because the beat matters.
$('snap').addEventListener('pointerdown', e => { if (!e.button) { e.preventDefault(); snapNow(); } });
$('snap').onclick = e => { if (!e.detail) { snapNow(); if (view === 'play' && !card) cv.focus({ preventScroll: true }); } };
$('clear').onclick = clear;
all('.snd').forEach(b => { b.onclick = () => { muted = !muted; setMuted(muted); audio.setMuted(muted); sound(); audio.pluck(196); if (view === 'play' && !card) cv.focus({ preventScroll: true }); }; });
$('lang').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; lang = b.dataset.l; setLang(lang); words(); };
$('copy').onclick = async () => {
  const d = String(G.day), day = `${d.slice(6)}.${d.slice(4, 6)}.${d.slice(0, 4)}`, iso = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`, duel = G.mode === 'duel';
  const mode = G.mode === 'rush' ? '' : ', ' + (G.mode === 'daily' ? `${t('daily')} ${lang === 'de' ? day : iso}` : t(duel ? 'two' : 'calm'));
  const song = G.log.slice(-40).map((e, i, l) => (e.chorus && !(i && l[i - 1].chorus) ? '(' : '') + e.n + (e.mult > 1 ? '×' + e.mult : '') + (e.chorus && !(l[i + 1] && l[i + 1].chorus) ? ')' : '')).join(' ');
  const out = `${t('shareTitle', mode, duel ? t('duelScore', fmt(G.scores[0]), fmt(G.scores[1])) : fmt(G.scores[0]))}\n${t('shareSong', song)}\n${location.origin + location.pathname}`;
  try { await navigator.clipboard.writeText(out); text('copy', t('copied')); } catch (e) { text('copy', t('copyFail')); }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); audio.sleep(); } else { clock = 0; if (view !== 'menu') audio.wake(); } });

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
  const frozen = view === 'play' && card;
  const g = cur();
  if (view !== 'over' && !frozen) {
    acc += dt;
    while (acc >= DT && view !== 'over' && !(view === 'play' && card)) {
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
          if (!g.over) say(t('hTimeout', player(e.who)) + ' ' + t(g.turn === e.who ? 'hTurnAgain' : 'hTurn', player(g.turn)), 3500);
          if (!g.over && view === 'play') startFinale();
        }
      }
      if (g.stand > 0 && Math.ceil(g.stand) < stand || view === 'play' && g.mode === 'duel' && g.live && g.clock < 4 && Math.ceil(g.clock) < tick) audio.pluck(262, 0, .12, .12);
      if (view === 'play' && g.mode === 'rush' && g.snaps && Math.floor(g.t) > Math.floor(g.t - DT)) checkGoals();
      if (g.over && view === 'play') finish(); else if (g.offer && view === 'play' && !card) offer();
    }
  }
  fx = fx.filter(f => now - f.t < f.d);
  let songs = g.songs, pos = g.bars + g.phase + acc / barTime(g), bar = barTime(g);
  if (view === 'over') {
    if (replay) stepReplay(dt);
    if (replay) { songs = replay.songs; pos = replay.pos; bar = 1.9; audio.song(songs, pos, bar, { loud: 1.5, chorus: !!replayed().chorus, drum: true }); }
    else { lastPos = (lastPos + dt / 2.5) % 1; pos = lastPos; } // the last song keeps turning, silently
  } else if (view === 'play') {
    if (!frozen) audio.song(songs, pos, bar, { chorus: !!g.chorus, drum: true, groove: g.groove[g.turn] });
    shown = shown.map((v, i) => { const d = G.scores[i] - v; return Math.abs(d) < 1 ? G.scores[i] : v + d * Math.min(1, dt * 12); });
    text('score', fmt(shown[0]));
    if (G.mode === 'duel') [0, 1].forEach(w => text($('c' + w).children[1], fmt(shown[w])));
    ui();
  }
  if (view !== 'menu') spin(songs, pos % 1);
  const w = view === 'over' && G.mode === 'duel' && G.scores[1] > G.scores[0] ? 1 : g.turn;
  const scene = { g, songs, phase: pos % 1, who: w, now, fx, born, grab, key: view === 'play' ? key : 0, at: view === 'play' ? focus : null, missed: view === 'over' && !replay ? missed : null, shake: now > shakeAt ? shake : 0, chorus: !!replay && !!replayed().chorus, playing: view !== 'over' };
  draw(cx, scene);
  if (card === 'over') { // the board again, small, on the result card
    const s = Math.round(mini.clientWidth * Math.min(3, devicePixelRatio || 1));
    if (s && mini.width !== s) { mini.width = mini.height = s; mx.setTransform(s / SIDE, 0, 0, s / SIDE, RIM * s / SIDE, RIM * s / SIDE); }
    draw(mx, { ...scene, fx: [], shake: 0 });
  }
  requestAnimationFrame(loop);
}
globalThis.twang = { get game() { return G; } }; // for checks in the browser console
audio.setMuted(muted);
size(); words(); setView('menu'); show('menu');
requestAnimationFrame(loop);
