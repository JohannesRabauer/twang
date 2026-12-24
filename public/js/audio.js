// All sound is made here with WebAudio: two instruments in one pentatonic scale.
let ac = null, out = null, muted = false, done = 0;
export function setMuted(m) { muted = m; if (out) out.gain.value = m ? 0 : .8; }
function audio() {
  if (muted) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const c = ac.createDynamicsCompressor();
      out = ac.createGain(); out.gain.value = .8;
      out.connect(c).connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch (e) { ac = null; }
  return ac;
}
export const wake = () => { audio(); };
export function sleep() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }

function voice(a, o, node, t, vol, len) {
  const v = a.createGain();
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(vol, t + .004);
  v.gain.exponentialRampToValueAtTime(.0008, t + len);
  node.connect(v).connect(out);
  o.start(t); o.stop(t + len + .03);
}
// Player one: a plucked rubber band.
export function pluck(f, at = 0, vol = .2, len = .35, bend = 1.06) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + Math.max(0, at), o = a.createOscillator(), l = a.createBiquadFilter();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f * bend, t); o.frequency.exponentialRampToValueAtTime(f, t + .07);
  l.type = 'lowpass'; l.Q.value = 5;
  l.frequency.setValueAtTime(f * 6, t); l.frequency.exponentialRampToValueAtTime(f * 1.2, t + len);
  o.connect(l); voice(a, o, l, t, vol, len);
}
// Player two: a wooden marimba bar.
function marimba(f, at, vol, len) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + Math.max(0, at);
  for (const [r, v, d] of [[1, 1.5, 1], [3.9, .45, .35]]) {
    const o = a.createOscillator(); o.frequency.value = f * r;
    voice(a, o, o, t, vol * v, len * d);
  }
}
// A short hiss: the hat of the chorus and the drum roll.
let hiss = null;
export function hat(at = 0, vol = .06, len = .05) {
  const a = audio(); if (!a) return;
  if (!hiss) { hiss = a.createBuffer(1, a.sampleRate / 4, a.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const o = a.createBufferSource(), f = a.createBiquadFilter();
  o.buffer = hiss; f.type = 'highpass'; f.frequency.value = 6500; o.connect(f);
  voice(a, o, f, a.currentTime + Math.max(0, at), vol, Math.min(.2, len));
}
const kick = (at, vol) => pluck(49, at, vol, .2, 2.6);
const SCALE = [0, 3, 5, 7, 10], OCT = { 3: 0, 4: 0, 5: 1, 6: 1, 7: 2, 8: 2, 9: 3 };
export const pitch = (i, oct = 1) => 110 * 2 ** (oct + Math.floor(i / 5) + SCALE[i % 5] / 12);
export function play(who, f, at = 0, vol = .15, len = .35) { who ? marimba(f, at, vol, len) : pluck(f, at, vol, len); }

// Schedules the beats of the running loops a little ahead, so frame drops do not make them stumble.
// In the chorus a drum kit joins in.
export function song(songs, pos, bar, loud = 1, chorus = false) {
  if (muted || !ac || ac.state !== 'running') { done = pos; return; }
  if (done < pos || done > pos + 1) done = pos;
  const to = pos + .13 / bar, hits = new Map();
  if (to <= done) return;
  songs.forEach((s, who) => {
    for (const k in s) {
      const n = +k, notes = s[k].notes;
      for (let i = Math.ceil(done * n - 1e-6); i / n < to - 1e-9; i++) {
        const at = i / n, c = ((i % n) + n) % n, key = Math.round(at * 2520);
        hits.set(key, (hits.get(key) || 0) + 1);
        const vol = (c ? .045 : .07) * loud * (n < 5 ? 1.5 : 1);
        play(who, pitch(notes[c % notes.length], OCT[n]), (at - pos) * bar, vol, n < 5 ? .5 : .28);
      }
    }
  });
  for (const [k, n] of hits) if (n > 1) pluck(55, (k / 2520 - pos) * bar, Math.min(.24, .07 * n) * loud, .22, 1.7);
  if (chorus) for (let i = Math.ceil(done * 8 - 1e-6); i / 8 < to - 1e-9; i++) { const at = (i / 8 - pos) * bar; if (i % 2) hat(at, .07 * loud); else kick(at, .22 * loud); }
  done = to;
}
