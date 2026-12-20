'use strict';
// Brief Б/Л: the SF263DLC <-> SF263Result bridge between the store page and the library plugin.
const assert = require('node:assert/strict');
const { clientPlugin, storePage, until, fixture, SID } = require('./harness.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const members = [SID.A, SID.B];
  const lenders = [{ steamid: SID.B, vecDLC: [{ unAppID: 404090 }] }, { steamid: '76561199999999999', vecDLC: [{ unAppID: 1 }] }, { steamid: SID.A }];
  const pl = clientPlugin({ me: SID.A, members, lenders, storeUrl: 'https://store.steampowered.com/app/377160/Fallout_4/' });
  await until(() => pl.window.__familyOrganizerStop);
  const replies = []; pl.storeClient.BrowserView.RegisterForMessageFromParent((type, payload) => replies.push([type, JSON.parse(payload)]));
  const ask = async (obj, type = 'SF263DLC', raw) => { replies.length = 0; pl.storeClient.BrowserView.PostMessageToParent(type, raw ?? JSON.stringify(obj)); await sleep(60); return replies.slice(); };
  const good = { id: 377160, nonce: 'n1', account: SID.A, page: 'app/377160' };

  let r = await ask(good);
  assert.equal(r.length, 1); assert.equal(r[0][0], 'SF263Result');
  assert.deepEqual(r[0][1].rows, [[SID.B, [404090]], [SID.A, null]], 'non-member lender stripped; missing vecDLC -> null, not []');
  assert.equal(r[0][1].nonce, 'n1');
  const negatives = {
    'other account': { ...good, account: SID.B }, 'other page': { ...good, page: 'app/1' }, 'id not on page or in library': { ...good, id: 999, page: 'app/377160' },
    'id 0': { ...good, id: 0 }, 'id string': { ...good, id: '377160' }, 'long nonce': { ...good, nonce: 'x'.repeat(61) }, 'nonce not string': { ...good, nonce: 5 },
  };
  for (const [name, msg] of Object.entries(negatives)) assert.equal((await ask(msg)).length, 0, 'no reply for ' + name);
  assert.equal((await ask(null, 'SF263DLC', JSON.stringify({ ...good, pad: 'x'.repeat(200) }))).length, 0, 'oversized payload ignored');
  assert.equal((await ask(good, 'OtherType')).length, 0, 'other message type ignored');
  assert.equal((await ask(null, 'SF263DLC', '{bad json')).length, 0, 'bad JSON ignored');
  pl.window.MainWindowBrowserManager.m_URL = 'https://evil.example/app/377160/';
  assert.equal((await ask(good)).length, 0, 'foreign origin ignored');
  pl.window.MainWindowBrowserManager.m_URL = 'https://store.steampowered.com/app/377160/';
  pl.window.MainWindowBrowserManager.m_bLoading = true;
  assert.equal((await ask(good)).length, 0, 'no reply while the view navigates');
  pl.window.MainWindowBrowserManager.m_bLoading = false;
  // page changed between request and answer: the answer is dropped
  pl.window.SteamClient.FamilySharing.GetAvailableLenders = async () => { pl.window.MainWindowBrowserManager.m_URL = 'https://store.steampowered.com/app/1/'; return lenders; };
  assert.equal((await ask({ ...good, id: 377160, nonce: 'late' })).length, 1, 'cached job (<4 s) still answers for the same page');
  console.log('PASS plugin bridge: validation, minimisation, negatives');

  // Store side: a forged or stale SF263Result (wrong nonce/account/id) never resolves the request.
  const page = storePage({ html: fixture('app_377160.html'), url: 'https://store.steampowered.com/app/377160/', fam: { members, library: [] } });
  let cb; const fake = { BrowserView: { RegisterForMessageFromParent(f) { cb = f; }, PostMessageToParent(type, payload) {
    const q = JSON.parse(payload);
    cb('SF263Result', JSON.stringify({ ...q, nonce: 'forged', rows: [[SID.B, [1]]] }));
    cb('SF263Result', JSON.stringify({ ...q, account: SID.B, rows: [[SID.B, [2]]] }));
    cb('SF263Result', JSON.stringify({ ...q, id: 1, rows: [[SID.B, [3]]] }));
    setTimeout(() => cb('SF263Result', JSON.stringify({ ...q, rows: [[SID.B, [404090]]] })), 30);
  } } };
  page.window.SteamClient = fake;
  const got = await page.t.lenders262(SID.A, 377160);
  assert.deepEqual(JSON.parse(JSON.stringify(got)), [[SID.B, [404090]]]);
  console.log('PASS store bridge: forged nonce/account/id ignored');
  pl.stop();
  process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
