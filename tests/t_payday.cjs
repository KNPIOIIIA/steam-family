'use strict';
// Brief Б: PAYDAY 2 (218620) real page with 78 DLC rows. Three copies: B 74 DLC, C 32 (subset of B), D none.
// Unique DLC in family = 74 (not 74+32). Then the browser build (no SteamClient): Friends limit 20 must leave
// unchecked rows as "?" and never as "–". Also counts requests per page view (Brief К).
const assert = require('node:assert/strict');
const { storePage, clientPlugin, until, fixture, readDlcTable, SID, USERSCRIPT } = require('./harness.cjs');

const html = fixture('app_218620.html');
const pageIds = [...html.matchAll(/<a class="game_area_dlc_row[^"]*"[^>]*?href="https:\/\/store\.steampowered\.com\/app\/(\d+)/g)].map(m => +m[1]);

(async () => {
  assert.equal(pageIds.length, 78, 'real page has 78 DLC rows');
  const all = JSON.parse(fixture('appdetails_218620.json'))['218620'].data.dlc;
  assert.equal(all.length, 78, 'appdetails lists 78 DLC');
  const b74 = pageIds.slice(0, 74), c32 = b74.slice(0, 32);
  const members = [SID.A, SID.B, SID.C, SID.D];
  const fam = { members, names: { [SID.A]: 'A', [SID.B]: 'B', [SID.C]: 'C', [SID.D]: 'D' }, library: [{ appid: 218620, owners: [SID.B, SID.C, SID.D], name: 'PAYDAY 2' }], wishlists: {} };
  const vec = ids => ids.map(unAppID => ({ unAppID }));
  const pl = clientPlugin({ me: SID.A, members, storeUrl: 'https://store.steampowered.com/app/218620/', lenders: [{ steamid: SID.B, vecDLC: vec(b74) }, { steamid: SID.C, vecDLC: vec(c32) }, { steamid: SID.D, vecDLC: [] }] });
  await until(() => pl.window.__familyOrganizerStop);
  const pg = storePage({ html, url: 'https://store.steampowered.com/app/218620/', fam, client: pl.storeClient });
  const t1 = await until(() => { const r = readDlcTable(pg.document); return r && /74 of 78/.test(r.summary) && r; }, 15000);
  const head = Object.fromEntries(t1.heads.map(h => [h.name, h.count]));
  assert.equal(head.B, '74 DLC'); assert.equal(head.C, '32 DLC'); assert.equal(head.D, '0 DLC');
  const di = t1.heads.findIndex(h => h.name === 'D');
  assert.ok(pageIds.every(id => t1.rows[id][di] === '–'), 'D copy visible with empty list: all "–"');
  console.log('PASS PAYDAY 2 client: 74 unique of 78, B 74, C 32, D 0 (no double count)');
  pl.stop();

  // Browser build: no SteamClient; OwnedGames private (403); Friends says B owns the first 50 page DLC.
  const owns = Object.fromEntries(pageIds.slice(0, 50).map(id => [id, [SID.B]]));
  const fam2 = { ...fam, library: [{ appid: 218620, owners: [SID.B], name: 'PAYDAY 2' }], friendsOwn: owns };
  const br = storePage({ html, url: 'https://store.steampowered.com/app/218620/', fam: fam2, file: USERSCRIPT });
  const t2 = await until(() => { const r = readDlcTable(br.document); return r && r.status.some(s => /Friends · 20\/20/.test(s)) && r; }, 15000);
  await new Promise(r => setTimeout(r, 200));
  const t3 = readDlcTable(br.document);
  const bi = t3.heads.findIndex(h => h.name === 'B');
  assert.equal(t3.heads[bi].count, '20 DLC', 'only 20 Friends lookups (limit in code)');
  const unchecked = pageIds.slice(20).map(id => t3.rows[id][bi]);
  assert.ok(unchecked.every(v => v === 'unknown'), 'rows past the limit are "?" (unknown), never "–"');
  const friends = br.fetchLog.filter(u => u.includes('GetFriendsGameplayInfo')).length;
  assert.equal(friends, 20);
  console.log('PASS browser build: Friends limit 20 respected, rows past limit stay "?"; requests per page view =', br.fetchLog.length, JSON.stringify(br.fetchLog.reduce((m, u) => (m[u.replace(/\?.*/, '')] = (m[u.replace(/\?.*/, '')] || 0) + 1, m), {})));
  process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
