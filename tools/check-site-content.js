// Run: python3 -m http.server 8766 & then NODE_PATH=$(npm root -g) node tools/check-site-content.js
// Checks the planner banner/announcements/food bank needs and the This Sunday box against fake data (clock set to Mon Nov 30, 2026).
const { chromium } = require('playwright');
const S = (v) => ({ stringValue: v }), A = (a) => ({ arrayValue: a.length ? { values: a } : {} }), M = (o) => ({ mapValue: { fields: o } });
const doc = { name: 'x', fields: {
  banner: M({ title: S('Advent & Christmas at Bethlehem'), lines: A([S('Midweek · Wed 6:30 pm')]), from: S('2026-11-15'), until: S('2026-12-24') }),
  announcements: A([M({ title: S('Soup & <b>Supper</b>'), text: S('Wednesdays\n5:30 pm'), until: S('') }), M({ title: S('Old'), text: S(''), until: S('2026-11-01') }), M({ title: S('Choir'), text: S('Thu 7 pm'), until: S('2026-12-10') })]),
  foodBankNeeds: A([S('Peanut butter'), S('Canned fruit'), S('Rice')]) } };
const feed = { thisSunday: { date: '2026-11-29', name: 'First Sunday in Advent', readings: { Gospel: 'Mark 11:1–10' } },
  upcoming: [{ date: '2026-12-06', name: 'Second Sunday in Advent', sermonTitle: 'War Is Over', readings: { 'First Reading': 'Isaiah 40:1–11', Epistle: '2 Peter 3:8–14', Gospel: 'Mark 1:1–8' } },
             { date: '2026-12-13', name: 'Third Sunday in Advent' }], calendar: [], bulletins: [], messengers: [] };
// Publish now (site/bulletins): Advent 2 published with a Messenger, Advent 1 taken down, a javascript: link never becomes an href
const pubDoc = { name: 'y', fields: { items: A([
  M({ date: S('2026-12-06'), name: S('Second Sunday in Advent'), bulletinUrl: S('https://www.canva.com/design/DAx/view'), messengerUrl: S('https://example.org/messenger-dec.pdf') }),
  M({ date: S('2026-11-29'), name: S('First Sunday in Advent'), bulletinUrl: S(''), messengerUrl: S('') }),
  M({ date: S('2026-11-15'), name: S('Bad'), bulletinUrl: S('javascript:alert(1)'), messengerUrl: S('') }) ]) } };
async function page(b, mode, feedData, w = 1280, pub = null) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  await ctx.addInitScript(() => { const T = new Date('2026-11-30T15:00:00Z').getTime(); const O = Date; globalThis.Date = class extends O { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } }; });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/firestore.googleapis.com/**', (r) => /\/site\/bulletins/.test(r.request().url()) ? (pub ? r.fulfill({ json: pub }) : r.fulfill({ status: 404, json: {} })) : mode === 'ok' ? r.fulfill({ json: doc }) : mode === '403' ? r.fulfill({ status: 403, json: {} }) : mode === 'empty' ? r.fulfill({ json: { name: 'x', fields: { banner: { nullValue: null }, announcements: A([]), foodBankNeeds: A([]) } } }) : r.abort());
  await pg.route('**/this-sunday.json', (r) => r.fulfill({ json: feedData, headers: { 'access-control-allow-origin': '*' } }));
  await pg.goto('http://localhost:8766/'); await pg.waitForTimeout(800); return { pg, errs };
}
(async () => {
  const b = await chromium.launch(); let fail = 0; const eq = (l, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) fail++; console.log((ok ? 'ok   ' : 'FAIL ') + l + ': ' + JSON.stringify(g) + (ok ? '' : ' want ' + JSON.stringify(w))); };
  let { pg, errs } = await page(b, 'ok', feed);
  eq('banner shown', await pg.isVisible('#seasonal'), true);
  eq('banner text', await pg.textContent('#seasonal strong'), 'Advent & Christmas at Bethlehem');
  eq('announcements live', await pg.$$eval('#annList .notice h3', (n) => n.map((x) => x.textContent)), ['Soup & <b>Supper</b>', 'Choir']);
  eq('no injected bold', await pg.locator('#annList b').count(), 0);
  eq('section visible', await pg.isVisible('#announcements'), true);
  eq('this Sunday skips past', await pg.textContent('#tsName'), 'Second Sunday in Advent');
  eq('readings', await pg.$$eval('#tsReadings dd', (n) => n.map((x) => x.textContent)), ['Isaiah 40:1–11', '2 Peter 3:8–14', 'Mark 1:1–8']);
  eq('coming up excludes picked', await pg.$$eval('#tsNext li', (n) => n.map((x) => x.textContent)), ['Dec 13Third Sunday in Advent']);
  eq('no Advent 1 in box', (await pg.textContent('#this-sunday')).includes('First Sunday'), false);
  await pg.screenshot({ path: require('os').tmpdir() + '/' + Math.random().toString(36).slice(2) + '.png', fullPage: false, clip: { x: 0, y: 0, width: 1280, height: 900 } });
  await pg.locator('#announcements').screenshot({ path: require('os').tmpdir() + '/' + Math.random().toString(36).slice(2) + '.png' });
  await pg.goto('http://localhost:8766/#food-bank'); await pg.waitForTimeout(800);
  eq('needs', await pg.$$eval('#fbNeedsList li', (n) => n.map((x) => x.textContent)), ['Peanut butter', 'Canned fruit', 'Rice']);
  await pg.locator('.foodbank').screenshot({ path: require('os').tmpdir() + '/' + Math.random().toString(36).slice(2) + '.png' });
  eq('errors', errs, []);
  for (const m of ['403', 'abort']) {
    ({ pg, errs } = await page(b, m, feed));
    eq(m + ': hard-coded banner still shows', await pg.isVisible('#seasonal'), true);
    eq(m + ': no announcements', await pg.isVisible('#announcements'), false);
    eq(m + ': errors', errs, []);
  }
  ({ pg } = await page(b, 'empty', { thisSunday: { date: '2026-11-29', name: 'First Sunday in Advent' }, upcoming: [] }));
  eq('empty doc: banner off', await pg.isVisible('#seasonal'), false);
  eq('no future Sunday: box hidden', await pg.isVisible('#this-sunday'), false);
  ({ pg } = await page(b, 'ok', feed, 390));
  eq('phone width', await pg.evaluate(() => document.documentElement.scrollWidth), 390);
  await pg.locator('#announcements').screenshot({ path: require('os').tmpdir() + '/' + Math.random().toString(36).slice(2) + '.png' });
  // Publish now
  const feedB = Object.assign({}, feed, { bulletins: [{ date: '2026-11-29', name: 'First Sunday in Advent', url: 'https://old.example/advent1.pdf' }, { date: '2026-11-22', name: 'Last Sunday', url: 'https://old.example/last.pdf' }] });
  ({ pg, errs } = await page(b, 'ok', feedB, 1280, pubDoc));
  eq('pub: this week button', await pg.getAttribute('#tsBulletin', 'href'), 'https://www.canva.com/design/DAx/view');
  eq('pub: button visible', await pg.isVisible('#tsBulletin'), true);
  eq('pub: list newest first, Advent 1 taken down, bad link dropped', await pg.$$eval('#bulletinFeed a', (n) => n.map((x) => x.getAttribute('href'))), ['https://www.canva.com/design/DAx/view', 'https://old.example/last.pdf']);
  eq('pub: messenger', await pg.$$eval('#messengerFeed a', (n) => n.map((x) => x.textContent)), ['December 2026Messenger']);
  eq('pub: no javascript href anywhere', await pg.locator('a[href^="javascript"]').count(), 0);
  eq('pub: errors', errs, []);
  ({ pg, errs } = await page(b, 'ok', feedB, 1280, null));
  eq('no pub doc: feed list unchanged', await pg.$$eval('#bulletinFeed a', (n) => n.map((x) => x.getAttribute('href'))), ['https://old.example/advent1.pdf', 'https://old.example/last.pdf']);
  eq('no pub doc: no button', await pg.isVisible('#tsBulletin'), false);
  console.log(fail ? fail + ' FAILED' : 'all passed'); await b.close();
})();
