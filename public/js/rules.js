// The rules of Twang. No DOM in here, so everything can be run and tested in Node.

export const W = 100, H = 100, R = 2.3, DT = 1 / 60;
export const CAP = 30, DAILY = 20, DUEL_PINS = 14, DUEL_TURNS = 8, DUEL_CLOCK = 15;
export const PAY = { 3: 10, 4: 40, 5: 120, 6: 400, 7: 1200, 8: 3600, 9: 9000 };
export const SHAPES = [3, 4, 5, 6, 7, 8, 9];
export const NEED = [3, 4, 4, 5];       // different shapes that start the chorus, by verse
export const CHORUS_TIME = 9, CHORUS_BANDS = 4, FULL = 20; // seconds in Rush, bands elsewhere; pins on the board after the drop
export const LOUDER = 6;               // every earlier chorus adds one to the multiplier, up to here
export const BEATS = 4, GROOVE = 2;    // steady beats per bar; steps a player can climb by snapping on them
export const KINDS = ['classic', 'soft', 'pearl', 'beat']; // bands to play with, see README
export const EARLY = .12, LATE = .15;  // seconds around a moment that still count
const GRID = 2520;                     // divisible by 3..9, so beats compare exactly
export const HOLD = .5;                // in Rush a band on the beat holds the pins back this long
// After each chorus the player picks one of two of these. It lasts until the end of the run.
export const PERKS = ['echo', 'small', 'keep', 'big', 'pearls', 'hold', 'stars', 'slack', 'window'];
const BASE_PERKS = 6, PERK_EVERY = 5;  // the others join after 5, 10 and 15 goals
export const perkPool = goals => PERKS.slice(0, BASE_PERKS + Math.floor(goals / PERK_EVERY));
const QUEUE = 9, SPARSE = 10, EMPTY = 4, ROLL_WARN = 1.6, ROLL_GAP = .28, THIN = 13;

export const cap9 = n => Math.min(9, n);
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

export function random(g) {
  g.s = (g.s + 0x6D2B79F5) | 0;
  let t = Math.imul(g.s ^ g.s >>> 15, 1 | g.s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

// ---- Bands ----
export function hull(ps) {
  if (ps.length < 3) return ps.slice();
  const s = ps.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const half = q => {
    const h = [];
    for (const p of q) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return half(s).concat(half(s.reverse()));
}
export const inside = (h, p) => h.length > 2 && h.every((a, i) => cross(a, h[(i + 1) % h.length], p) > 0);

// A band is good when every chosen pin is a corner and no other pin is inside.
// A soft band may trap one.
export function check(pins, sel, slack = 0) {
  const on = pins.filter(p => sel.includes(p.id)), h = hull(on), bad = [], caught = [];
  if (on.length > 2) {
    for (const p of on) if (!h.includes(p)) bad.push(p.id);
    for (const p of pins) if (!sel.includes(p.id) && inside(h, p)) caught.push(p.id);
    if (caught.length > slack) bad.push(...caught);
  }
  return { h, bad, caught, n: on.length, ok: on.length > 2 && !bad.length };
}
export const look = g => check(g.pins, g.sel, g.kind === 'soft' || g.perks.slack ? 1 : 0);

// Largest empty convex polygon: fans of empty triangles from each lowest pin.
export function bestBand(pins) {
  let best = [];
  for (const p of pins) {
    const q = pins.filter(a => a !== p && (a.y > p.y || a.y === p.y && a.x > p.x)).sort((a, b) => -cross(p, a, b)), n = q.length;
    if (n + 1 <= best.length) continue;
    const L = q.map(() => []);
    for (let j = 1; j < n; j++) for (let i = 0; i < j; i++) {
      let clear = true;
      for (let k = i + 1; k < j && clear; k++) if (cross(q[i], q[j], q[k]) > 0) clear = false;
      if (!clear) continue;
      let len = 3, from = -1;
      for (let k = 0; k < i; k++) if (L[k][i] && L[k][i].len + 1 > len && cross(q[k], q[i], q[j]) > 0) { len = L[k][i].len + 1; from = k; }
      L[i][j] = { len, from };
      if (len > best.length) {
        best = [q[j]];
        let a = i, b = j;
        while (a >= 0) { best.push(q[a]); const f = L[a][b].from; b = a; a = f; }
        best.push(p);
      }
    }
  }
  return best;
}

// ---- The song: one loop per shape. An n-corner band beats n times per bar. ----
export const barTime = g => g.mode === 'rush' ? Math.max(2, 2.5 - .006 * g.t) : 2.5;
export const shapesOf = song => SHAPES.filter(n => song[n]);

// Every point of the bar where a shape beats, and which shapes beat there.
export function moments(shapes) {
  const at = new Map();
  for (const n of shapes) for (let i = 0; i < n; i++) {
    const k = i * GRID / n;
    if (at.has(k)) at.get(k).push(n); else at.set(k, [n]);
  }
  return [...at].sort((a, b) => a[0] - b[0]).map(([k, s]) => ({ at: k / GRID, n: s.length, shapes: s }));
}
// Different shapes this verse still needs before its chorus.
export const need = g => NEED[Math.min(g.verse, NEED.length - 1)] + (g.kind === 'beat' ? 1 : 0);
// How many of a player's shapes beat together right now (at least 1). In the chorus: all of them,
// always, plus one for every earlier chorus.
export function multNow(g, who = g.turn) {
  if (g.chorus) return shapesOf(g.songs[who]).length + Math.min(LOUDER, g.verse);
  if (g.kind === 'pearl') return 1;
  const bar = barTime(g);
  let best = 1;
  for (const m of moments(shapesOf(g.songs[who]))) {
    let d = (g.phase - m.at) * bar;
    if (d > bar / 2) d -= bar; else if (d < -bar / 2) d += bar;
    if (d >= -EARLY && d <= LATE && m.n > best) best = m.n;
  }
  return best > 1 && g.kind === 'beat' ? best + 1 : best;
}
// The steady beat. Seconds from the nearest one, negative before it.
export function offBeat(g) { const q = g.phase * BEATS; return (q - Math.round(q)) / BEATS * barTime(g); }
export const onBeat = g => { const d = offBeat(g), w = g.perks.window ? 1.5 : 1; return d >= -.09 * w && d <= .11 * w; };
// A band on the beat climbs one step, a band off it starts again. The step after the snap counts for that snap,
// so off the beat a band is worth exactly its normal points, never less.
export const grooveNow = (g, who = g.turn) => onBeat(g) ? Math.min(GROOVE, g.groove[who] + 1) : 0;
// What a band of n corners would earn right now.
export function worth(g, n, pearls = 0, forced = false) {
  const s = cap9(n), pay = PAY[s] * (g.perks.small && s < 5 ? 3 : 1) * (g.perks.big && s > 6 ? 2 : 1);
  return pay * (forced ? 1 : multNow(g) * (1 + grooveNow(g))) * 2 ** pearls * (finale(g) ? 2 : 1);
}
// The melody of a band: its corners in order, high corners sound high.
export function melody(h) {
  let top = 0;
  h.forEach((p, i) => { if (p.y < h[top].y) top = i; });
  return h.map((_, i) => Math.max(0, Math.min(4, Math.floor(5 * (1 - h[(top + i) % h.length].y / H)))));
}
const opening = kept => kept ? { 3: { notes: [0, 2, 4] } } : {};
// Adds a band to its player's song. A new verse starts from silence. A joker also adds the
// smallest shape still missing. In a duel, a band snapped on a together moment silences the
// same shape in the rival's song.
export function addLoop(songs, e, duel) {
  if (e.reset) songs[e.who] = opening(e.kept);
  const song = songs[e.who], rival = songs[1 - e.who], fresh = !song[e.n];
  song[e.n] = { notes: e.notes };
  const extra = e.joker ? SHAPES.find(n => !song[n]) || 0 : 0;
  if (extra) song[extra] = { notes: e.notes };
  const silenced = !!(duel && e.dot > 1 && rival[e.n]);
  if (silenced) delete rival[e.n];
  return { fresh, silenced, extra };
}

// ---- Pins ----
// New pins avoid other pins and avoid lying nearly in line with two others.
function spot(g) {
  const all = g.pins.concat(g.next);
  let pick, top = -1;
  for (let t = 0; t < 50; t++) {
    const c = { x: 6 + random(g) * (W - 12), y: 6 + random(g) * (H - 12) };
    let d = 99, alt = 99;
    for (const a of all) d = Math.min(d, Math.hypot(a.x - c.x, a.y - c.y));
    if (d < 8.5 && top >= 0) continue;
    for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) {
      const a = all[i], b = all[j];
      alt = Math.min(alt, Math.abs(cross(a, b, c)) / Math.max(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(a.x - c.x, a.y - c.y), Math.hypot(b.x - c.x, b.y - c.y)));
    }
    const v = d < 8.5 ? d / 1e3 : Math.min(alt, 1.5);
    if (v > top) { top = v; pick = c; }
  }
  const p = { id: g.nid++, x: pick.x, y: pick.y, pearl: g.nid > 14 && random(g) < (g.kind === 'pearl' ? .17 : .09) * (g.perks.pearls ? 2 : 1) };
  if (g.mode !== 'duel' && !p.pearl && g.nid > 26 && random(g) < (g.perks.stars ? .1 : .035)) p.joker = true;
  return p;
}
export const arrivals = g => g.mode === 'daily' ? 5 : g.snaps < 5 ? 3 : g.snaps < 12 ? 4 : g.snaps < 22 ? 5 : g.snaps < 34 ? 6 : 7 + Math.floor((g.snaps - 34) / 14);
export const interval = g => Math.max(.07, 1.08 * Math.pow(.5, g.t / 50));
const standTime = g => Math.max(1, 9 - 1.6 * g.stands);
function refill(g) {
  const n = g.mode === 'rush' ? Math.max(3, g.roll) : g.mode === 'duel' ? QUEUE : Math.max(arrivals(g), THIN - g.pins.length); // big bands need a full board
  while (g.next.length < n) g.next.push(spot(g));
}

// ---- A game ----
export function newGame(mode, seed, first = 0, kind = 'classic') {
  const g = {
    mode, s: seed | 0, nid: 1, pins: [], next: [], sel: [], songs: [{}, {}], phase: 0, bars: 0,
    scores: [0, 0], turn: mode === 'duel' ? first : 0, first, turns: 0, clock: DUEL_CLOCK, live: false,
    kind, seed: seed | 0, groove: [0, 0], inTime: 0, streak: 0, bestStreak: 0, perks: {}, pool: null, offer: null, verse: 0, chorus: null, chorusSnaps: 0, choruses: 0, roll: 0, rolls: 0, rollAt: 18,
    snaps: 0, perfect: 0, together: 0, log: [], t: 0, timer: 1.5, hold: 0, stand: 0, stands: 0, over: '',
  };
  for (let i = 0, n = mode === 'duel' ? DUEL_PINS : 12; i < n; i++) g.pins.push(spot(g));
  refill(g);
  return g;
}
export function toggle(g, id) {
  if (g.over || g.offer || !g.pins.some(p => p.id === id)) return false;
  g.live = true; // the duel clock starts with the first touch
  if (g.sel.includes(id)) g.sel = g.sel.filter(i => i !== id); else g.sel.push(id);
  return true;
}
// A, B B, A A, B B ... A: two in a row cancels the edge of going first.
export const turnOf = (g, k) => (g.first + (k + 1 >> 1)) % 2;
// The last two turns of each player count double, so a duel stays open to the end.
export const finale = g => g.mode === 'duel' && g.turns >= 2 * DUEL_TURNS - 4;
function endTurn(g) {
  g.sel = []; g.turns++; g.clock = DUEL_CLOCK;
  if (g.turns >= 2 * DUEL_TURNS) g.over = 'done'; else g.turn = turnOf(g, g.turns);
}
// The chorus: every band counts as often as the song has shapes. In Rush it runs on the
// clock, no pin falls, and a shower of pins fills the board first.
function drop(g) {
  const rush = g.mode === 'rush', max = (rush ? CHORUS_TIME : CHORUS_BANDS) - (g.kind === 'soft' ? (rush ? 3 : 1) : 0) + (g.perks.echo ? (rush ? 3 : 1) : 0);
  let got = [];
  g.chorus = { left: max, max }; g.chorusSnaps = 0; g.choruses++;
  if (rush) { g.hold = g.roll = 0; got = shower(g, FULL); }
  return got;
}
function shower(g, n) { const got = []; while (g.pins.length < n) { const p = spot(g); got.push(p); g.pins.push(p); } return got; }
function endChorus(g) { g.chorus = null; g.verse++; g.songs[0] = opening(g.perks.keep); g.fresh = true; g.timer = Math.max(g.timer, .6); deal(g); }
// Two things to choose from for the next verse. The game stands still until pick() is called.
function deal(g) {
  const left = (g.pool || []).filter(p => !g.perks[p] && !(p === 'hold' && g.mode !== 'rush') && !(p === 'slack' && g.kind === 'soft') && !(p === 'pearls' && g.kind === 'pearl'));
  if (left.length < 2) return;
  const r = { s: g.seed ^ g.verse * 0x9E3779B1 }, a = left.splice(Math.floor(random(r) * left.length), 1)[0];
  g.offer = [a, left[Math.floor(random(r) * left.length)]];
}
export function pick(g, id) {
  if (!g.offer || !g.offer.includes(id)) return false;
  g.perks[id] = true; g.offer = null;
  if (id === 'keep') g.songs[0] = opening(true);
  return true;
}
export function snap(g, forced = false) {
  const c = look(g);
  if (g.over || g.offer || !c.ok) return null;
  const who = g.turn, duel = g.mode === 'duel', n = c.n, shape = cap9(n), most = bestBand(g.pins).length;
  const pearls = c.h.filter(p => p.pearl).length, pts = worth(g, n, pearls, forced), dot = forced ? 1 : multNow(g), beat = !forced && onBeat(g), sel = g.sel;
  const groove = forced ? 0 : grooveNow(g), mult = dot * (1 + groove);
  if (!forced) { g.groove[who] = groove; g.streak = beat ? g.streak + 1 : 0; }
  if (beat) { g.inTime++; g.bestStreak = Math.max(g.bestStreak, g.streak); }
  const entry = { n: shape, who, notes: melody(c.h).slice(0, 9), pts, mult, dot, beat, pearls, perfect: n >= most && n > 3 };
  if (c.h.some(p => p.joker)) entry.joker = true;
  if (g.chorus) entry.chorus = ++g.chorusSnaps;
  if (g.fresh) { entry.reset = true; if (g.perks.keep) entry.kept = true; }
  g.fresh = false;
  const { fresh, silenced, extra } = addLoop(g.songs, entry, duel);
  g.scores[who] += pts; g.snaps++; g.log.push(entry); g.live = true;
  if (n >= most && n > 3) g.perfect++;
  if (dot > 1 && !g.chorus) g.together++;
  if (beat && !g.chorus) g.hold = HOLD * (g.perks.hold ? 2 : 1); // in Rush the pins hold their breath
  g.pins = g.pins.filter(p => !sel.includes(p.id) && !c.caught.includes(p.id));
  g.sel = []; g.stand = 0;
  let landed = [];
  if (duel) {
    landed = g.next.splice(0, n); g.pins.push(...landed); refill(g); endTurn(g);
  } else if (g.mode !== 'rush') {
    if (g.mode === 'daily' && g.snaps >= DAILY) g.over = 'done';
    else {
      landed = g.next; g.pins = g.pins.concat(landed); g.next = [];
      if (g.pins.length > CAP) g.over = 'full'; else refill(g);
    }
  }
  let began = false, ended = false;
  if (!duel && !g.over) {
    if (g.chorus) { if (g.mode !== 'rush' && --g.chorus.left <= 0) { endChorus(g); ended = true; } }
    else if (shapesOf(g.songs[0]).length >= need(g)) { landed = landed.concat(drop(g)); began = true; }
  }
  return { began, ended, extra, dot, beat, groove, joker: !!entry.joker, chorus: entry.chorus || 0, who, pts, n, shape, mult, most, perfect: n >= most && n > 3, pearls, pins: c.h, landed, fresh, silenced, forced };
}

// One fixed step of 1/60 s. Returns what happened, for sound and pictures.
export function step(g) {
  const ev = [];
  if (g.over || g.offer) return ev;
  g.phase += DT / barTime(g);
  if (g.phase >= 1) { g.phase -= 1; g.bars++; }
  if (g.mode === 'duel' && g.live) {
    g.clock -= DT;
    if (g.clock <= 0) {
      const who = g.turn, r = snap(g, true); // a finished band still counts, without the bonus
      if (!r) endTurn(g);
      ev.push({ timeout: r, who });
    }
  }
  if (g.mode !== 'rush' || !g.snaps) return ev;
  if (g.stand > 0) {
    g.stand -= DT;
    if (g.stand <= 0) { g.stand = 0; g.over = 'full'; }
    return ev;
  }
  if (g.chorus) {
    g.t += DT; g.chorus.left -= DT;
    if (g.chorus.left <= 0) {
      endChorus(g); g.rollAt = Math.max(g.rollAt, g.t + 6);
      ev.push({ ended: shower(g, SPARSE) }); // a new verse never starts by waiting
    }
    return ev;
  }
  if (g.hold > 0 && g.pins.length > EMPTY) { g.hold -= DT; g.t += DT; return ev; } // the pace still rises
  g.t += DT; g.timer -= DT * (g.pins.length <= EMPTY ? 9 : g.pins.length < SPARSE ? 4 : 1); // no waiting on an almost empty board
  // The drum roll: every so often a handful of pins is announced, then lands at once. The last is a joker.
  if (!g.roll && g.t >= g.rollAt) {
    g.roll = 4 + Math.min(3, g.rolls++); g.rollAt = g.t + 24; refill(g);
    const j = g.next[g.roll - 1]; j.joker = true; j.pearl = false;
    g.timer = ROLL_WARN; ev.push({ roll: g.roll });
  }
  if (g.timer > 0) return ev;
  if (g.roll) g.timer = --g.roll ? ROLL_GAP : interval(g) + 1; else g.timer += interval(g);
  const p = g.next.shift();
  g.pins.push(p); refill(g); ev.push({ land: p });
  if (g.pins.length >= CAP) { g.stand = standTime(g); g.stands++; g.roll = 0; }
  return ev;
}
