'use strict';
// Brief Г/К: limits found in code: 12 package sets (family270.js plan section), 32 bases for lender lookups (collect263),
// 20 Friends lookups and 200 DLC rows (drawDlc). Steam itself renders at most 200 DLC rows (Rocksmith 2014: 200 of 758).
const assert = require('node:assert/strict');
const { storePage, fixture, SID } = require('./harness.cjs');

// 13 editions: the cheapest exact cover is the 13th set; the UI must say only the first 12 were checked.
const block = (pkg, title, ids, price) => `<div class="game_area_purchase_game_wrapper"><div class="game_area_purchase_game"><input type="hidden" name="subid" value="${pkg}"><h2>Buy ${title}</h2><div class="package_contents_ctn"><p class="package_contents"><b>Includes ${ids.length} items:</b> ${ids.map(i => `<a href="https://store.steampowered.com/app/${i}/">G${i}</a>`).join(', ')}</p></div><div class="game_purchase_action"><div class="discount_block game_purchase_discount" data-price-final="${price}"><div class="discount_final_price">${price / 100}₴</div></div></div></div></div>`;
let html = '<html><body><div class="apphub_AppName" id="appHubAppName">G10</div><div id="game_area_purchase">';
html += block(1, 'Edition', [10, 11, 12], 90000);
for (let k = 2; k <= 13; k++) html += block(k, 'Decoy ' + k, [11, 12, 1000 + k], 80000);
html += block(14, 'Cheap', [10, 11, 12, 2000], 10000);
html += '</div></body></html>';
const p = storePage({ html, url: 'https://store.steampowered.com/app/10/', fam: { members: [SID.A], library: [] } });
const cat = p.t.catalog27(p.document, 10);
assert.equal(cat.editions.length, 14);
const host = p.t.edition27(cat, cat.editions[0], { members: [SID.A], games: {}, people: {} }, SID.A, { apps: new Set(), packs: new Set() });
const plan = host.shadowRoot.querySelector('.plan').textContent;
assert.match(plan, /First 12 sets checked/, 'limit is disclosed');
assert.match(plan, /Lowest checked total/, 'not presented as a global minimum');
assert.doesNotMatch(plan, /Cheap/, 'the 13th (cheapest) set is outside the checked range (code limit 12)');
console.log('PASS 12/13 sets: limit disclosed, result labelled "lowest checked"');

// 32/33 bases for lender lookups
(async () => {
  const asked = new Set();
  p.window.SteamClient = { BrowserView: { RegisterForMessageFromParent() {}, PostMessageToParent(type, payload) { asked.add(JSON.parse(payload).id); } } };
  const d = { games: {} }; const ids = Array.from({ length: 33 }, (_, i) => 500 + i);
  for (const id of ids) d.games[id] = { o: [SID.B], type: 1 };
  await p.t.collect263(d, SID.A, ids);
  assert.equal(asked.size, 32, 'collect263 asks at most 32 bases');
  console.log('PASS 32/33 bases: 33rd base not queried (unknown, not absent)');
  // Steam caps the DLC list: real Rocksmith 2014 page
  const rows = (fixture('app_221680.html').match(/<a class="game_area_dlc_row/g) || []).length;
  const total = JSON.parse(fixture('appdetails_221680.json'))['221680'].data.dlc?.length;
  console.log('INFO Rocksmith 2014: page rows', rows, 'appdetails DLC', total);
  assert.equal(rows, 200);
  process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
