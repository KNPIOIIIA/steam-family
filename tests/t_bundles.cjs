'use strict';
// Brief В: Skyrim + Fallout 4 Anniversary bundle 24386 and Fallout Franchise 3782 on the real Fallout 4 page (UAH prices).
const assert = require('node:assert/strict');
const { storePage, fixture, SID } = require('./harness.cjs');

const SKY = [489830, 1746860], FO = [377160, 435870, 480630, 3868650, 435880, 435881, 490650, 404090, 480631];
function setup(gd) {
  const p = storePage({ html: fixture('app_377160.html'), url: 'https://store.steampowered.com/app/377160/', fam: { members: [SID.A, SID.B], library: [] }, beforeScript: w => { if (gd) w.GDynamicStore = gd; } });
  const offers = Object.fromEntries([...p.t.offers(p.document, 377160)].map(x => [x.o.id, x]));
  const d = { members: [SID.A, SID.B], games: { 489830: { o: [SID.B], type: 1 }, 377160: { o: [SID.B], type: 1 } }, people: { [SID.A]: { n: 'A' }, [SID.B]: { n: 'B' } } };
  return { p, offers, d };
}
const lines = host => Object.fromEntries([...host.shadowRoot.querySelectorAll('.line')].map(l => [l.querySelector('span').textContent.replace(' (you)', ''), [l.querySelector('em').textContent, l.lastChild.textContent]]));

// B owns both bases and every DLC (bridge data for both bases), A owns nothing.
{
  const { p, offers, d } = setup();
  p.t.checked261.set(p.t.key261(SID.A, SID.B, 489830), [1746860]);
  p.t.checked261.set(p.t.key261(SID.A, SID.B, 377160), FO.filter(x => x !== 377160));
  const { node, o } = offers[24386];
  const h = p.t.comparison(p.t.personalize(node, o, { apps: new Set(), packs: new Set() }), d, SID.A, 377160, null);
  const L = lines(h);
  assert.match(L.B[0], /All owned · 2 of 2/, 'B: 2/2 editions');
  assert.equal(L.B[1], '—', 'no repurchase price for B');
  assert.match(L.A[1], /^1 128₴$/, 'A pays the full visible price');
  // Item selector (bundle page: no focus app): each edition, then "All items" again
  const h0 = p.t.comparison(p.t.personalize(node, o, { apps: new Set(), packs: new Set() }), d, SID.A, 0, null);
  const sel = h0.shadowRoot.querySelector('select'); const hh = h0;
  sel.selectedIndex = 1; sel.onchange();
  assert.match(lines(hh).B[0], /Game owned · 2 of 2/, 'Skyrim AE: 2/2');
  sel.selectedIndex = 2; sel.onchange();
  assert.match(lines(hh).B[0], /Game owned · 9 of 9/, 'Fallout 4 AE: 9/9');
  sel.selectedIndex = 0; sel.onchange();
  assert.match(lines(hh).B[0], /All owned · 2 of 2/);
  console.log('PASS В bundle 24386: B 2/2 Skyrim, 9/9 Fallout, 2/2 editions, no repurchase price; selector round trip');
}
// Upgrade 1746860 removed and the Skyrim lender request timed out: partial package must not become complete or free.
{
  const { p, offers, d } = setup();
  p.t.checked261.set(p.t.key261(SID.A, SID.B, 377160), FO.filter(x => x !== 377160));
  const { node, o } = offers[24386];
  const L = lines(p.t.comparison(p.t.personalize(node, o, { apps: new Set(), packs: new Set() }), d, SID.A, 377160, null));
  assert.doesNotMatch(L.B[0], /All owned/);
  assert.match(L.B[0], /1\/2/);
  assert.notEqual(L.B[1], '—'); assert.doesNotMatch(L.B[1], /≈ 0\s?₴/);
  console.log('PASS В Skyrim unknown: partial stays partial, price is not 0 (' + L.B[1] + ')');
}
// Fallout Franchise 3782: personal price from Steam (A 1/8, 1 991 ₴) is kept; B estimate 2/8 ≈ 1 803 ₴; not 2 043 ₴.
{
  const { p, offers, d } = setup({ m_bLoadComplete: true, s_rgPersonalizedBundleData: { 3782: { m_cTotalItemsInBundle: 8, m_cUserItemsInBundle: 7, m_nFinalPriceInCentsWithBundleDiscount: 199100 } } });
  d.games[404090] = { o: [SID.B], type: 3 }; d.games[22370] = { o: [SID.A], type: 1 };
  const { node, o } = offers[3782];
  const L = lines(p.t.comparison(p.t.personalize(node, o, { apps: new Set([22370]), packs: new Set([2644]) }), d, SID.A, 377160, null));
  assert.match(L.A[0], /1 of 8/); assert.match(L.A[1], /^1 991₴$/);
  assert.match(L.B[0], /2 of 8/); assert.match(L.B[1], /^≈ 1 803₴$/, 'estimate marked with ≈');
  assert.doesNotMatch(JSON.stringify(L), /2.043/);
  console.log('PASS В Franchise 3782: A 1/8 1 991₴ personal, B 2/8 ≈ 1 803₴ estimate (Steam format)');
}
process.exit(0);
