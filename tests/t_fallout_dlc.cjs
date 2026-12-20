'use strict';
// Brief Б: Fallout 4 (377160) historical example on the real store page (fixture), A views, B is sole owner.
// Client bridge (real index.js <-> real family270.js) returns 9 DLC for B. Expect B 9/10 + base, 598110 "–".
const assert = require('node:assert/strict');
const { storePage, clientPlugin, until, fixture, readDlcTable, SID } = require('./harness.cjs');

const B_DLC = [3868650, 540810, 404090, 435870, 435880, 435881, 480630, 480631, 490650];

async function scenario({ owner = 'B', dlc = B_DLC, viewer = 'A' } = {}) {
  const me = SID[viewer], own = SID[owner];
  const members = [SID.A, SID.B, SID.C];
  const fam = {
    members, names: { [SID.A]: 'Игрок A', [SID.B]: 'Игрок B', [SID.C]: 'Игрок C' },
    library: [{ appid: 377160, owners: [own], name: 'Fallout 4' }],
    wishlists: { [SID.A]: [], [SID.B]: [], [SID.C]: [] },
    userdata: { rgOwnedApps: viewer === owner ? [377160, ...dlc] : [], rgOwnedPackages: [] },
  };
  const plugin = clientPlugin({ me, members, storeUrl: 'https://store.steampowered.com/app/377160/Fallout_4/', lenders: id => id === 377160 && viewer !== owner ? [{ steamid: own, vecDLC: dlc.map(unAppID => ({ unAppID })) }] : [] });
  await until(() => plugin.window.__familyOrganizerStop);
  const page = storePage({ html: fixture('app_377160.html'), url: 'https://store.steampowered.com/app/377160/Fallout_4/', me, fam, client: plugin.storeClient });
  try {
    const t = await until(() => { const r = readDlcTable(page.document); return r && r.status.some(s => /Friends|OwnedGames/.test(s)) && r; }, 15000);
    await new Promise(r => setTimeout(r, 300));
    return { table: readDlcTable(page.document), page, plugin };
  } finally { page.window.close(); plugin.stop(); }
}

(async () => {
  const { table } = await scenario();
  const ids = Object.keys(table.rows).filter(k => k !== 'base').map(Number);
  assert.equal(ids.length, 10, 'page lists 10 DLC rows');
  const bIndex = table.heads.findIndex(h => h.name === 'Игрок B');
  assert.ok(bIndex >= 0, 'B column present: ' + JSON.stringify(table.heads));
  assert.equal(table.heads[bIndex].count, '9 DLC');
  assert.equal(table.rows.base[bIndex], 'Owned');
  for (const id of B_DLC) assert.equal(table.rows[id][bIndex], 'check', 'B owns ' + id);
  assert.equal(table.rows[598110][bIndex], '–', '598110 is "not in visible list" for B');
  assert.match(table.summary, /9 of 10/);
  console.log('PASS fallout historical example: B 9/10 + base, 598110 "–"');

  // Anti-overfit: change owner and composition (Б: "поменяй владельца и состав").
  const alt = [404090, 435870, 598110];
  const r2 = await scenario({ owner: 'C', dlc: alt });
  const c = r2.table.heads.findIndex(h => h.name === 'Игрок C');
  assert.equal(r2.table.heads[c].count, '3 DLC');
  assert.equal(r2.table.rows[598110][c], 'check');
  assert.equal(r2.table.rows[3868650][c], '–');
  assert.match(r2.table.summary, /3 of 10/);
  console.log('PASS owner/composition swap: C 3/10');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
