import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { strings, pickLang } from '../public/js/strings.js';
import { GOALS } from '../public/js/goals.js';
import { KINDS } from '../public/js/rules.js';
const { en, de } = strings, read = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');

test('German and English have the same keys, kinds and parameters', () => {
  assert.deepEqual(Object.keys(de), Object.keys(en));
  for (const k in en) {
    assert.equal(typeof de[k], typeof en[k], k);
    assert.equal(de[k].length && Array.isArray(en[k]) ? de[k].length : 0, Array.isArray(en[k]) ? en[k].length : 0, k);
    if (typeof en[k] === 'function') {
      assert.equal(de[k].length, en[k].length, k);
      const args = ['7a', '8b', '9c'].slice(0, en[k].length);
      for (const l of [de, en]) for (const a of args) assert.ok(l[k](...args).includes(a), `${k} uses ${a}`);
    } else if (typeof en[k] === 'string') assert.ok(de[k].trim() && en[k].trim(), k);
  }
});
test('every goal and every band has its words in both languages', () => {
  for (const l of [de, en]) {
    for (const q of GOALS) assert.match(l.goal[q.what](q.n, String), q.n > 1 ? new RegExp(q.n) : /./, q.id);
    for (const k of KINDS) assert.ok(l.kind[k] && l.kindText[k].startsWith(l.kind[k]));
  }
  assert.deepEqual(Object.keys(de.goal), Object.keys(en.goal));
});
test('every key the page and the code use exists, and none is left over', () => {
  const html = read('index.html'), main = read('js/main.js');
  const used = new Set([...html.matchAll(/data-t="(\w+)"/g)].map(m => m[1]));
  for (const k of used) assert.ok(k in en, k);
  for (const k in en) assert.ok(used.has(k) || main.includes(`'${k}'`), `${k} is never used`);
  for (const m of main.matchAll(/\bt\('(\w+)'/g)) assert.ok(m[1] in en, m[1]);
});
test('German text uses real umlauts', () => {
  const all = Object.values(de).map(String).join(' ');
  assert.doesNotMatch(all, /\b(fuer|ueber|Baender|groesser|waehlt|Menue|moeglich)\b/i);
});
test('language: the saved choice wins, then the browser', () => {
  assert.equal(pickLang('', 'de-AT'), 'de'); assert.equal(pickLang('', 'fr'), 'en');
  assert.equal(pickLang('en', 'de'), 'en'); assert.equal(pickLang('', undefined), 'en');
});
test('nothing is loaded from another server', () => {
  for (const f of ['index.html', 'style.css', 'js/main.js', 'js/audio.js', 'js/draw.js', 'js/rules.js', 'js/store.js', 'js/goals.js'])
    assert.doesNotMatch(read(f).replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\//, f);
  assert.doesNotMatch(read('index.html'), /(src|href)="\//);
});
