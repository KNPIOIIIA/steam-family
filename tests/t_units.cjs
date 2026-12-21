'use strict';
// Pure logic against an independent oracle: plan27 (exact cover), displayed() price parsing,
// money() formatting, protobuf parser, catalog27/edition27 on the real Fallout 4 page with real UAH prices.
const assert = require('node:assert/strict');
const { storePage, fixture, SID } = require('./harness.cjs');

const p = storePage({ html: fixture('app_377160.html'), url: 'https://store.steampowered.com/app/377160/', fam: { members: [SID.A], library: [] } });
const t = p.t;
let pass = 0; const ok = m => { pass++; if (process.env.V) console.log('  ok', m); };

// ---- 1. plan27 vs brute force (seeded) ----
function rng(seed) { return () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; }
function oracle(missing, choices, singles) {
  let best = null; const n = choices.length;
  for (let m = 0; m < 1 << n; m++) {
    const picked = choices.filter((_, i) => m & (1 << i)); const cover = new Set(picked.flatMap(x => x.ids));
    let cost = picked.reduce((a, x) => a + x.cost, 0), okk = true;
    for (const id of missing) if (!cover.has(id)) { const s = singles.get(id); if (!s) { okk = false; break; } cost += s.cost; }
    if (okk && (best === null || cost < best)) best = cost;
  }
  return best;
}
const SEED = Number(process.env.SEED || 20261221);
const r = rng(SEED);
for (let k = 0; k < 400; k++) {
  const ids = Array.from({ length: 1 + Math.floor(r() * 7) }, (_, i) => 100 + i);
  const missing = ids.filter(() => r() < 0.8); if (!missing.length) missing.push(ids[0]);
  const choices = Array.from({ length: Math.floor(r() * 7) }, () => ({ ids: ids.filter(() => r() < 0.45), cost: 1 + Math.floor(r() * 50) * (r() < 0.2 ? 0 : 1) || 7 })).filter(x => x.ids.length);
  const singles = new Map(ids.filter(() => r() < 0.75).map(id => [id, { ids: [id], cost: 1 + Math.floor(r() * 30) }]));
  const got = t.plan27(missing, choices, singles), want = oracle(missing, choices, singles);
  assert.equal(got ? got.cost : null, want, 'seed ' + SEED + ' case ' + k + ' ' + JSON.stringify({ missing, choices, singles: [...singles] }));
  if (got) { // the plan must really cover every missing id, without double charging a choice
    const cover = new Set(got.parts.flatMap(x => x.ids)); for (const id of missing) assert.ok(cover.has(id));
    assert.equal(got.parts.reduce((a, x) => a + x.cost, 0), got.cost);
    assert.equal(new Set(got.parts).size, got.parts.length);
  }
}
ok('plan27 == brute force on 400 seeded cases, seed ' + SEED);

// ---- 2. displayed(): price text -> minor units ----
const cases = [['87₴', 8700], ['1 991₴', 199100], ['1 991₴', 199100], ['1 991 ₴', 199100], ['$19.99', 1999], ['$1,234.56', 123456],
  ['19,99€', 1999], ['1.234,56 €', 123456], ['R$ 59,90', 5990], ['¥ 1,980', 198000], ['₩ 21,500', 2150000], ['CHF 12.50', 1250],
  ['Rp 108 999', 10899900], ['125.000₫', 12500000], ['£0.99', 99], ['Free', null], ['', null], [undefined, null], ['€1.5', 150]];
for (const [s, n] of cases) assert.equal(t.displayed(s), n, 'displayed(' + JSON.stringify(s) + ')');
ok('displayed() ' + cases.length + ' currency formats');

// ---- 3. protobuf parser robustness ----
const U8 = p.window.Uint8Array;
assert.throws(() => t.fields(new U8([8, 0x80])), 'truncated varint must throw');
assert.throws(() => t.fields(new U8([10, 5, 1, 2])), 'length past end must throw');
assert.throws(() => t.fields(undefined));
assert.equal(Object.keys(t.fields(new U8([]))).length, 0);
assert.equal(t.fields(new U8(t.uint(76561190000000001n).length ? [8, ...t.uint(76561190000000001n)] : []))[1][0], 76561190000000001n);
ok('protobuf parser rejects truncated input, keeps 64-bit ids exact');

// ---- 4. real page: catalog27 + edition27 numbers (Brief Г, real prices 21.12.2026, cc=ua) ----
const cat = t.catalog27(p.document, 377160);
const byPkg = Object.fromEntries(cat.editions.map(e => [e.pkg, e]));
const pkgs = { 199943: 'pkg_199943.json', 1431931: 'pkg_1431931.json', 1425181: 'pkg_1425181.json' };
for (const [pkg, file] of Object.entries(pkgs)) {
  const real = Object.values(JSON.parse(fixture(file)))[0].data;
  assert.deepEqual([...byPkg[pkg].ids].sort(), real.apps.map(a => a.id).sort(), 'page contents of ' + pkg + ' == packagedetails');
  assert.equal(byPkg[pkg].cost, real.price.final, 'page price of ' + pkg + ' == packagedetails');
  assert.equal(byPkg[pkg].incomplete, false);
}
assert.deepEqual([...cat.editions.map(e => e.ids.length)], [7, 9, 8]);
ok('catalog27 on real page: GOTY 7, AE 9, Upgrade 8, ids and prices equal /api/packagedetails');

function plan(lic, pkg) {
  const h = t.edition27(cat, byPkg[pkg], { members: [SID.A], games: {}, people: {} }, SID.A, lic);
  return [...h.shadowRoot.querySelectorAll('.plan > *')].map(x => x.textContent).join(' / ');
}
const L = (...apps) => ({ apps: new Set(apps), packs: new Set() });
// Empty library, AE: base 87 + Upgrade 719 = 806, savings 93 vs 899 (Brief Г).
let s = plan(L(), 1431931);
assert.match(s, /Lowest checked total806₴/); assert.match(s, /Anniversary Upgrade719₴/); assert.match(s, /Fallout 487₴/); assert.match(s, /Savings93₴/);
// Only Creations Bundle missing: buy it alone, 359, savings 540 (Brief Г).
s = plan(L(377160, 435870, 480630, 435880, 435881, 490650, 480631, 404090), 1431931);
assert.match(s, /Lowest checked total359₴/); assert.match(s, /Savings540₴/);
// Upgrade without base must add the base (Brief Г "Один Upgrade без базы не подходит").
s = plan(L(), 1425181);
assert.match(s, /requires the base game/); assert.match(s, /806₴/);
// Everything owned: no repurchase price.
s = plan(L(377160, 435870, 480630, 435880, 435881, 490650, 480631, 404090, 3868650), 1431931);
assert.match(s, /No additional purchase needed/); assert.doesNotMatch(s, /₴/);
// Unknown licences: never a price claim for "you".
s = plan(null, 1431931); assert.match(s, /could not be checked/);
ok('edition27 real-price scenarios: 806/93, 359/540, base prerequisite, all-owned, no-licence');

// ---- 5. money(): Steam's own format for the currency, taken from the price Steam printed ----
// Samples are what Steam's store prints for each currency (UAH, JPY: whole units; BRL, JPY: space after the symbol).
const fmt = [
  // [minor units, sample Steam printed, expected]
  [199100, '1 991₴', '1 991₴'], [8700, '87₴', '87₴'], [180300, '87₴', '1 803₴'], [66367, '1 991₴', '664₴'],
  [1999, '$19.99', '$19.99'], [1916, '$19.99', '$19.16'], [123456, '$19.99', '$1,234.56'], [500, '$19.99', '$5.00'],
  [5990, '59,90€', '59,90€'], [123456, '59,90€', '1.234,56€'], [123456, '1 234,56€', '1 234,56€'], [5990, '59,90 €', '59,90 €'],
  [5990, 'R$ 59,90', 'R$ 59,90'], [123450, 'R$ 59,90', 'R$ 1.234,50'], [5000, 'R$ 59,90', 'R$ 50,00'],
  [59900, '599 pуб.', '599 pуб.'], [129900, '599 pуб.', '1 299 pуб.'],
  [198000, '¥ 1,980', '¥ 1,980'], [98000, '¥ 1,980', '¥ 980'], [1234500, '¥ 980', '¥ 12,345'],
];
for (const [n, sample, want] of fmt) assert.equal(t.money(n, sample), want, 'money(' + n + ', ' + JSON.stringify(sample) + ')');
ok('money() keeps symbol side, spacing, decimal mark and fraction digits for UAH, USD, EUR, BRL, RUB, JPY (' + fmt.length + ' cases)');
p.window.close();
console.log('PASS t_units (' + pass + ' groups, seed ' + SEED + ')');
