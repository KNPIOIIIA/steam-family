'use strict';
// SF-09: store request load on one game page (per-viewer cache, spacing, small concurrency, 429 and Retry-After).
// SF-02: Steam lists at most 200 DLC on a game page; the summary must name the real total (Rocksmith 2014: 758).
// Real Rocksmith 2014 page (fixture), synthetic family: A views, B owns the game, C is a member.
const assert = require('node:assert/strict');
const { storePage, until, fixture, readDlcTable, SID } = require('./harness.cjs');

const URL = 'https://store.steampowered.com/app/221680/';
const fam = () => ({
  members: [SID.A, SID.B, SID.C],
  library: [{ appid: 221680, owners: [SID.B], name: 'Rocksmith 2014' }],
  wishlists: { [SID.A]: [], [SID.B]: [], [SID.C]: [] },
  owned: { [SID.B]: [221680] },
});
const store = r => r.startsWith('/um/') || r.startsWith('/api/') || r.startsWith('/dynamicstore/') || r.startsWith('/app/');

// Wraps the stub fetch to record start time, end time and concurrency of every request.
function view({ session = {}, fail } = {}) {
  const calls = []; let active = 0, peak = 0;
  const f = fam();
  // the harness calls fail(url) twice per request (test, then return); answer both from one decision
  if (fail) { let last, res; f.fail = url => { if (url !== last) { last = url; res = fail(url); } return res; }; }
  const p = storePage({
    html: fixture('app_221680.html'), url: URL, fam: f,
    beforeScript: w => {
      for (const [k, v] of Object.entries(session)) w.sessionStorage.setItem(k, v);
      const inner = w.fetch;
      w.fetch = async (input, init) => {
        const c = { url: String(input), start: Date.now() }; calls.push(c);
        active++; peak = Math.max(peak, active);
        try { return await inner(input, init); } finally { active--; c.end = Date.now(); }
      };
    },
  });
  return { p, calls, peak: () => peak };
}
const finished = p => readDlcTable(p.document)?.status.some(s => /Friends · 20\/20/.test(s));
const panelText = d => [...d.querySelectorAll('*')].filter(n => n.shadowRoot).map(n => n.shadowRoot.textContent).join(' ');

(async () => {
  // First view: everything comes from Steam, paced.
  const first = view();
  await until(() => finished(first.p), 60000);
  const log1 = first.p.fetchLog.filter(store);
  const starts = first.calls.map(c => c.start).sort((a, b) => a - b);
  if (process.env.V) console.log(first.calls.map(c => (c.start - starts[0]) + ' ' + c.url.slice(0, 60)).join('\n'));
  const gaps = starts.slice(1).map((t, i) => t - starts[i]);
  console.log('INFO first view: ' + log1.length + ' store requests, peak in flight ' + first.peak() + ', min gap ' + Math.min(...gaps) + ' ms');
  assert.ok(log1.length >= 25, 'first view really asks Steam (' + log1.length + ')');
  assert.equal(log1.filter(r => r === '/um/Player/GetFriendsGameplayInfo/').length, 20, '20 Friends lookups on the first view');
  assert.ok(first.peak() <= 3, 'at most 3 requests in flight, saw ' + first.peak());
  assert.ok(Math.min(...gaps) >= 240, 'starts at least ~250 ms apart, min gap ' + Math.min(...gaps));
  console.log('PASS SF-09 first view: ' + log1.length + ' requests, <= 3 in flight, >= 250 ms apart');

  // SF-02 on the same page: 200 rows of 758.
  const summary = readDlcTable(first.p.document).summary;
  assert.equal(Object.keys(readDlcTable(first.p.document).rows).filter(k => k !== 'base').length, 200);
  assert.match(summary, /200 shown of 758/, 'SF-02: ' + summary);
  assert.doesNotMatch(summary, /of 200$/, 'SF-02: no bare "of 200"');
  console.log('PASS SF-02 Rocksmith 2014: summary "' + summary + '"');

  // Second view in the same tab (sessionStorage carried over): served from the per-viewer cache.
  const session = {};
  for (let i = 0; i < first.p.window.sessionStorage.length; i++) { const k = first.p.window.sessionStorage.key(i); session[k] = first.p.window.sessionStorage.getItem(k); }
  assert.ok(Object.keys(session).some(k => k.startsWith('sf272.' + SID.A + '.')), 'cache keys carry the viewer SteamID');
  first.p.window.close();
  const second = view({ session });
  await until(() => finished(second.p), 60000);
  const log2 = second.p.fetchLog.filter(store);
  console.log('INFO second view: ' + log2.length + ' store requests: ' + JSON.stringify(log2));
  assert.deepEqual(log2, ['/dynamicstore/userdata/'], 'second view within 10 minutes only re-reads the own licences');
  assert.match(readDlcTable(second.p.document).summary, /200 shown of 758/);
  second.p.window.close();

  // Another viewer in the same tab must not get A's cached answers.
  const other = storePage({ html: fixture('app_221680.html'), url: URL, me: SID.C, fam: fam(), beforeScript: w => { for (const [k, v] of Object.entries(session)) w.sessionStorage.setItem(k, v); } });
  await until(() => other.fetchLog.includes('/um/FamilyGroups/GetFamilyGroupForUser/'), 20000);
  other.window.close();
  console.log('PASS SF-09 second view: ' + log2.length + ' request (was ' + log1.length + '); another SteamID is not served from the cache');

  // Expired cache (older than 10 minutes) goes back to Steam.
  const old = {};
  for (const [k, v] of Object.entries(session)) { if (k.startsWith('sf272.')) { const x = JSON.parse(v); if (x && x.at) x.at -= 11 * 60000; old[k] = JSON.stringify(x); } else old[k] = v; }
  const third = view({ session: old });
  await until(() => third.p.fetchLog.includes('/um/FamilyGroups/GetSharedLibraryApps/'), 20000);
  third.p.window.close();
  console.log('PASS SF-09 cache older than 10 minutes is not used');

  // 429 with Retry-After: 1 on the first family read: waits >= 1 s, retries, page completes.
  {
    let n = 0;
    const v = view({ fail: url => url.pathname === '/um/FamilyGroups/GetFamilyGroupForUser/' && n++ === 0 ? new Response('', { status: 429, headers: { 'retry-after': '1' } }) : null });
    await until(() => finished(v.p), 60000);
    const g = v.calls.filter(c => c.url.includes('GetFamilyGroupForUser'));
    assert.equal(g.length, 2, 'retried once after 429');
    assert.ok(g[1].start - g[0].end >= 990, 'waited Retry-After: ' + (g[1].start - g[0].end) + ' ms');
    assert.ok(Number(v.p.window.sessionStorage.getItem('sf272.pause')) > 0, 'pause remembered for the next page in this tab');
    v.p.window.close();
    console.log('PASS SF-09 429 + Retry-After 1: waited ' + (g[1].start - g[0].end) + ' ms, retried, page complete');
  }
  // 429 without Retry-After: backs off 2 s.
  {
    let n = 0;
    const v = view({ fail: url => url.pathname === '/um/FamilyGroups/GetFamilyGroupForUser/' && n++ === 0 ? new Response('', { status: 429 }) : null });
    await until(() => v.calls.filter(c => c.url.includes('GetFamilyGroupForUser')).length === 2 && v.calls.filter(c => c.url.includes('GetFamilyGroupForUser'))[1].end, 20000);
    const g = v.calls.filter(c => c.url.includes('GetFamilyGroupForUser'));
    assert.ok(g[1].start - g[0].end >= 1990, 'backoff 2 s: ' + (g[1].start - g[0].end) + ' ms');
    v.p.window.close();
    console.log('PASS SF-09 429 without Retry-After: backoff ' + (g[1].start - g[0].end) + ' ms');
  }
  // Steady 429: gives up after 3 attempts and shows the error instead of hammering Steam.
  {
    const v = view({ fail: url => url.pathname === '/um/FamilyGroups/GetFamilyGroupForUser/' ? new Response('', { status: 429, headers: { 'retry-after': '0' } }) : null });
    await until(() => /HTTP 429/.test(panelText(v.p.document)), 20000);
    assert.equal(v.calls.filter(c => c.url.includes('GetFamilyGroupForUser')).length, 3, '3 attempts, then stop');
    v.p.window.close();
    console.log('PASS SF-09 steady 429: 3 attempts, error shown');
  }
  // Retry-After longer than a minute: no retry, later requests fail fast without reaching Steam.
  {
    const v = view({ fail: url => url.pathname === '/um/FamilyGroups/GetFamilyGroupForUser/' ? new Response('', { status: 429, headers: { 'retry-after': '600' } }) : null });
    await until(() => /HTTP 429/.test(panelText(v.p.document)), 20000);
    assert.equal(v.calls.filter(c => c.url.includes('GetFamilyGroupForUser')).length, 1, 'no retry inside a 10 minute Retry-After');
    v.p.window.close();
    console.log('PASS SF-09 Retry-After 600: no retry, error shown');
  }
  process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
