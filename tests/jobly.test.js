// Run with: npm test  (Node 18+, no extra packages)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const app = read('assets/app.js');
const draft = require('../api/draft.js');

const fakeRes = () => {
  const r = { code: 0, body: null };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  return r;
};

test('every element the script uses exists in the page', () => {
  const ids = [...app.matchAll(/\$\('#([\w-]+)/g)].map((m) => m[1]);
  for (const id of new Set(ids)) assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
});

test('every internal link leads to a real page', () => {
  const views = [...html.matchAll(/data-view="(\w+)"/g)].map((m) => m[1]);
  for (const [, v] of html.matchAll(/href="#\/(\w*)"/g)) assert.ok(v === '' || views.includes(v), `dead link #/${v}`);
});

test('every button has an English translation or an icon label', () => {
  for (const [tag] of html.matchAll(/<button[^>]*>/g)) {
    assert.ok(/data-en|data-en-label|data-a11y="(bigger|smaller|contrast|still|links|plain|reset)"/.test(tag), tag);
  }
});

test('no long dashes anywhere in the site', () => {
  for (const f of ['index.html', 'assets/app.js', 'README.md', 'README.he.md']) {
    assert.ok(!/[–—]/.test(read(f)), f);
  }
});

test('manifest icons exist', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(root, i.src)), i.src);
});

test('the AI endpoint refuses GET', async () => {
  const res = fakeRes();
  await draft({ method: 'GET' }, res);
  assert.equal(res.code, 405);
});

test('the AI endpoint explains a missing key', async () => {
  delete process.env.GEMINI_API_KEY;
  const res = fakeRes();
  await draft({ method: 'POST', body: {} }, res);
  assert.equal(res.code, 503);
});

test('the AI endpoint builds a prompt from the profile and cleans the answer', async () => {
  process.env.GEMINI_API_KEY = 'test';
  let sent;
  global.fetch = async (url, opts) => {
    sent = JSON.parse(opts.body).contents[0].parts[0].text;
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '**Hi** there — friend' }] } }] }) };
  };
  const res = fakeRes();
  await draft({ method: 'POST', body: { kind: 'linkedin', lang: 'en', company: 'Wix', profile: { name: 'Noya', skills: 'React' } } }, res);
  assert.equal(res.code, 200);
  assert.ok(sent.includes('Wix') && sent.includes('Noya') && sent.includes('LinkedIn message'));
  assert.ok(!/[–—*]/.test(res.body.text));
});
