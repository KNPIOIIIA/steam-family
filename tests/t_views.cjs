'use strict';
// Brief Е (statistics), Д (family wishlist paging), Л (XSS: untrusted names rendered as text), К (HTTP errors).
const assert = require('node:assert/strict');
const { storePage, until, fixture, SID } = require('./harness.cjs');

const EVIL = '<img src=x onerror="window.__pwned=1">';
function deepAll(root, sel, out = []) {
  for (const n of root.querySelectorAll('*')) { if (n.matches(sel)) out.push(n); if (n.shadowRoot) deepAll(n.shadowRoot, sel, out); }
  return out;
}
function deepText(root) { let s = ''; for (const n of root.querySelectorAll('*')) { if (n.shadowRoot) s += deepText(n.shadowRoot); } return s + root.textContent; }

async function openTab(fam, label, extra = {}) {
  const page = storePage({ html: fixture('app_377160.html'), url: 'https://store.steampowered.com/app/377160/', fam, ...extra });
  const box = await until(() => page.document.getElementById('sfo_box')?.shadowRoot);
  await until(() => box.querySelector('.row'), 10000); // owners/wishlist rendered
  [...box.querySelectorAll('button')].find(b => b.textContent === label).click();
  return page;
}

(async () => {
  // ---- Е: X at A, Y at A+B, Z at B+C -> 3 games, 5 copies, 2 multi-copy, 1 unique at A ----
  const fam = {
    members: [SID.A, SID.B, SID.C], names: { [SID.A]: 'Игрок A', [SID.B]: EVIL, [SID.C]: 'Игрок C' },
    library: [{ appid: 10, owners: [SID.A], name: 'X' }, { appid: 20, owners: [SID.A, SID.B], name: 'Y' }, { appid: 30, owners: [SID.B, SID.C], name: EVIL + 'Z' }, { appid: 377160, owners: [SID.B], name: 'Fallout 4' }],
    wishlists: { [SID.A]: Array.from({ length: 21 }, (_, i) => 1000 + i), [SID.B]: [1000, 1001], [SID.C]: [] },
  };
  fam.library = fam.library.filter(a => a.appid !== 377160).concat([{ appid: 377160, owners: [SID.B], name: 'Fallout 4', r: 0 }]);
  // statistics excludes nothing else; keep Fallout 4 out of the X/Y/Z arithmetic by checking deltas
  let page = await openTab(fam, 'My family');
  const stats = await until(() => deepAll(page.document, '.sfstats')[0]?.shadowRoot?.querySelector('.metric') && deepAll(page.document, '.sfstats')[0].shadowRoot);
  const metrics = [...stats.querySelectorAll('.metric')].map(m => m.querySelector('b').textContent);
  assert.deepEqual(metrics.slice(0, 3), ['4', '6', '2'], 'X,Y,Z + Fallout(B): 4 games, 6 copies, 2 multi');
  const rowA = [...stats.querySelectorAll('tr')].find(tr => tr.textContent.includes('Игрок A'));
  assert.deepEqual([...rowA.querySelectorAll('td .num')].map(b => b.textContent), ['2', '1', '1'], 'A: 2 games, 1 unique, 1 duplicate');
  const shares = [...stats.querySelectorAll('.split span')].map(s => parseFloat(s.textContent.replace(',', '.')));
  assert.ok(Math.abs(shares.reduce((a, b) => a + b, 0) - 100) < 0.2, 'contributions sum to 100 %: ' + shares);
  console.log('PASS Е statistics counts and contribution sum');

  // ---- Л: untrusted names stay text ----
  assert.equal(page.window.__pwned, undefined);
  assert.equal(deepAll(page.document, 'img[onerror]').length, 0, 'no element built from markup in names');
  assert.ok(deepText(page.document).includes(EVIL), 'hostile name shown literally');
  // (windows stay open until process exit; closing them under pending timers throws)
  console.log('PASS Л hostile names rendered as text');

  // ---- Д: family wishlist paging 21 -> 20 + 1 ----
  page = await openTab(fam, 'Family wishlist');
  const pane = await until(() => { const d = page.document.querySelector('dialog.sfWindow #sf17pane'); return d && /of 21/.test(d.textContent) && d; });
  assert.match(pane.textContent, /1–20 of 21/);
  [...pane.querySelectorAll('button')].find(b => /Next/.test(b.textContent)).click();
  assert.match(pane.textContent, /21–21 of 21/);
  // "Shared interests" (mode 4) = wanted by 2+ members: 1000, 1001
  [...page.document.querySelectorAll('dialog.sfWindow #sf17bar button')].find(b => b.textContent === 'Shared interests').click();
  await until(() => /1–2 of 2/.test(pane.textContent));
  // (windows stay open until process exit; closing them under pending timers throws)
  console.log('PASS Д wishlist paging 20/21 and shared interests');

  // ---- К: Steam errors surface as messages, never a crash or a fake result ----
  for (const [name, res] of [['500', new Response('x', { status: 500 })], ['429', new Response('x', { status: 429 })],
    ['html', new Response('<html>login</html>', { status: 200, headers: { 'content-type': 'text/html' } })],
    ['eresult', new Response(new Uint8Array(0), { status: 200, headers: { 'content-type': 'application/octet-stream', 'x-eresult': '15' } })]]) {
    const f2 = { ...fam, fail: u => u.pathname.includes('GetSharedLibraryApps') ? res.clone() : null };
    const pg = storePage({ html: fixture('app_377160.html'), url: 'https://store.steampowered.com/app/377160/', fam: f2 });
    const box = await until(() => pg.document.getElementById('sfo_box')?.shadowRoot);
    const msg = await until(() => /Steam error/.test(box.textContent) && box.textContent, 8000);
    assert.doesNotMatch(msg, /Family Sharing supported/);
    // window left open: its pending timers would hit a closed document; process exits below
  }
  console.log('PASS К HTTP 500/429, HTML instead of protobuf, x-eresult 15 -> error message');
  process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
