'use strict';
// Test harness: loads the real store script (family270.js) and the real library plugin (index.js)
// into jsdom windows with local stubs. No network. Target tree = SF_ROOT (default: the repo this file is in).
const fs = require('fs'), path = require('path');
const { JSDOM } = require(require.resolve('jsdom', { paths: [__dirname, path.join(__dirname, '..', 'node_modules')] }));

const ROOT = path.resolve(process.env.SF_ROOT || path.join(__dirname, '..'));
const STORE_JS = path.join(ROOT, 'steamui/skins/SteamFamily/family270.js');
const PLUGIN_JS = path.join(ROOT, 'millennium/plugins/family-organizer/.millennium/Dist/index.js');
const USERSCRIPT = path.join(ROOT, 'userscript/steam-family.user.js');
const FIX = path.join(__dirname, 'fixtures/raw');

// Expose closure internals for unit tests. The anchor line exists in v2.7 and must stay in fixed builds.
const ANCHOR = '  if(!app){if(bundlePage';
const EXPOSE = 'window.__sfTest={plan27,displayed,money,catalog27,offer,offers,personalize,fields,uint,fixed,owners,edition27,comparison,checked261,key261,extra261,prefs,lenders262,query263,collect263};\n';
function storeSource(file = STORE_JS) {
  const src = fs.readFileSync(file, 'utf8');
  const i = src.indexOf(ANCHOR);
  if (i < 0) throw Error('anchor missing in ' + file);
  return src.slice(0, i) + EXPOSE + src.slice(i);
}

// ---------- protobuf helpers (independent of product code) ----------
const pb = {
  varint(n) { n = BigInt(n); const a = []; while (n >= 128n) { a.push(Number(n & 127n) | 128); n >>= 7n; } a.push(Number(n)); return a; },
  key(f, w) { return pb.varint((f << 3) | w); },
  v(f, n) { return [...pb.key(f, 0), ...pb.varint(n)]; },
  f64(f, n) { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return [...pb.key(f, 1), ...b]; },
  bytes(f, arr) { arr = [...arr]; return [...pb.key(f, 2), ...pb.varint(arr.length), ...arr]; },
  str(f, s) { return pb.bytes(f, Buffer.from(String(s), 'utf8')); },
  msg(f, parts) { return pb.bytes(f, parts.flat()); },
  decode(buf) {
    const out = {}; let i = 0;
    const rd = () => { let n = 0n, s = 0n; for (;;) { const x = buf[i++]; n |= BigInt(x & 127) << s; s += 7n; if (x < 128) return n; } };
    while (i < buf.length) {
      const t = Number(rd()), f = t >>> 3, w = t & 7; let v;
      if (w === 0) v = rd(); else if (w === 1) { v = buf.readBigUInt64LE(i); i += 8; }
      else if (w === 2) { const l = Number(rd()); v = buf.subarray(i, i + l); i += l; } else if (w === 5) { i += 4; continue; }
      (out[f] ??= []).push(v);
    }
    return out;
  },
};
const packed64 = ids => { const b = Buffer.alloc(8 * ids.length); ids.forEach((x, k) => b.writeBigUInt64LE(BigInt(x), 8 * k)); return b; };

// ---------- synthetic family ----------
// Players are anonymised: A (me), B, C ... SteamIDs are synthetic.
const SID = { A: '76561190000000001', B: '76561190000000002', C: '76561190000000003', D: '76561190000000004' };
const ACC = s => Number(BigInt(s) & 4294967295n);

function protoResponse(bytes, { status = 200, eresult = '1', type = 'application/octet-stream' } = {}) {
  return new Response(Buffer.from(bytes), { status, headers: { 'content-type': type, 'x-eresult': eresult } });
}

function makeFetch(fam, log) {
  return async (input, init = {}) => {
    const url = new URL(String(input), 'https://store.steampowered.com');
    log.push(url.pathname + (url.pathname.startsWith('/um/') ? '' : url.search));
    if (fam.fail && fam.fail(url)) return fam.fail(url);
    const req = url.searchParams.get('input_protobuf_encoded');
    const body = req ? pb.decode(Buffer.from(req, 'base64')) : {};
    const p = url.pathname;
    if (p === '/dynamicstore/userdata/') return new Response(JSON.stringify(fam.userdata || { rgOwnedApps: [], rgOwnedPackages: [] }), { headers: { 'content-type': 'application/json' } });
    if (p === '/api/appdetails') return new Response(JSON.stringify({ [url.searchParams.get('appids')]: { success: true, data: { categories: fam.categories || [] } } }), { headers: { 'content-type': 'application/json' } });
    if (p === '/um/FamilyGroups/GetFamilyGroupForUser/') {
      return protoResponse([...pb.v(1, fam.gid || 4242), ...pb.msg(8, fam.members.map(m => pb.msg(2, [pb.f64(1, m)])))]);
    }
    if (p === '/um/FamilyGroups/GetSharedLibraryApps/') {
      return protoResponse(fam.library.map(a => pb.msg(1, [pb.v(1, a.appid), pb.bytes(2, packed64(a.owners)), pb.str(6, a.name || 'App ' + a.appid), pb.v(10, a.r || 0), pb.v(11, a.date || 0), pb.v(14, a.type ?? 1)])).flat());
    }
    if (p === '/um/Player/GetPlayerLinkDetails/') {
      return protoResponse(fam.members.map(m => pb.msg(1, [pb.msg(1, [pb.f64(1, m), ...(fam.avatars?.[m] ? pb.bytes(9, Buffer.from(fam.avatars[m], 'hex')) : []), pb.str(10, fam.names?.[m] ?? 'Player ' + m.slice(-1))])])).flat());
    }
    if (p === '/um/Wishlist/GetWishlist/') {
      const sid = String(body[1][0]);
      if (!fam.wishlists || !(sid in fam.wishlists)) return protoResponse([], { status: 403 });
      return protoResponse(fam.wishlists[sid].map((id, k) => pb.msg(1, [pb.v(1, id), pb.v(2, k)])).flat());
    }
    if (p === '/um/Player/GetOwnedGames/') {
      const sid = String(body[1][0]), filter = (body[4] || []).map(Number);
      if (!fam.owned || !(sid in fam.owned)) return protoResponse([], { status: 403 });
      return protoResponse(fam.owned[sid].filter(id => !filter.length || filter.includes(id)).map(id => pb.msg(2, [pb.v(1, id)])).flat());
    }
    if (p === '/um/Player/GetFriendsGameplayInfo/') {
      const id = Number(body[1][0]);
      return protoResponse((fam.friendsOwn?.[id] || []).map(s => pb.msg(5, [pb.f64(1, s)])).flat());
    }
    if (p === '/um/StoreBrowse/GetItems/') return protoResponse([]);
    return new Response('not found', { status: 404 });
  };
}

function stubDialogs(window) {
  const P = window.HTMLDialogElement.prototype;
  P.show = function () { this.setAttribute('open', ''); };
  P.showModal = function () { this.setAttribute('open', ''); };
  P.close = function () { if (this.hasAttribute('open')) { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); } };
}

function storePage({ html, url, me = SID.A, fam, prefs, client, file, beforeScript }) {
  const dom = new JSDOM(html, { url, runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  stubDialogs(window);
  window.TextDecoder = TextDecoder; window.TextEncoder = TextEncoder;
  const fetchLog = [];
  window.fetch = makeFetch(fam, fetchLog);
  let cfg = window.document.getElementById('application_config');
  if (!cfg) { cfg = window.document.createElement('div'); cfg.id = 'application_config'; window.document.body.append(cfg); }
  cfg.setAttribute('data-userinfo', JSON.stringify(me ? { steamid: me, country_code: 'UA' } : {}));
  if (prefs) window.localStorage.setItem('steamFamily.preferences.v1', JSON.stringify(prefs));
  if (client) window.SteamClient = client;
  if (beforeScript) beforeScript(window);
  window.eval(storeSource(file));
  return { dom, window, document: window.document, fetchLog, t: window.__sfTest };
}

// Library plugin in a "client" window wired to a store BrowserView stub.
function clientPlugin({ me = SID.A, members, lenders, storeUrl, file = PLUGIN_JS }) {
  const dom = new JSDOM('<!doctype html><html lang="en"><head></head><body></body></html>', { url: 'https://steamloopback.host/index.html', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom; stubDialogs(window);
  const listeners = []; let toStore = null; const calls = [];
  const view = { on(ev, fn) { if (ev === 'message') listeners.push(fn); }, PostMessage(type, payload) { toStore && toStore(type, payload); } };
  window.MainWindowBrowserManager = { m_browser: view, m_URL: storeUrl, m_bLoading: false };
  window.SteamClient = { FamilySharing: { GetAvailableLenders: async id => { calls.push(id); return typeof lenders === 'function' ? lenders(id) : lenders; } } };
  window.App = { GetCurrentUser: () => ({ strSteamID: me, strFamilyGroupID: '4242', rgFamilyGroupMembers: members.map(s => ({ accountid: ACC(s) })) }) };
  window.appStore = { GetAppOverviewByAppID: () => null, allApps: [] };
  window.SteamUIStore = { WindowStore: { MainWindowInstance: { BrowserWindow: { document: window.document } } } };
  window.eval(fs.readFileSync(file, 'utf8'));
  // Store-side BrowserView stub that talks to this plugin.
  const storeClient = {
    BrowserView: {
      RegisterForMessageFromParent(cb) { toStore = cb; },
      PostMessageToParent(type, payload) { for (const fn of listeners) fn(type, payload); },
    },
  };
  return { dom, window, view, storeClient, calls, stop() { window.__familyOrganizerStop?.(); window.close(); } };
}

async function until(fn, ms = 8000, step = 25) {
  const end = Date.now() + ms; let v;
  while (Date.now() < end) { try { v = fn(); if (v) return v; } catch {} await new Promise(r => setTimeout(r, step)); }
  throw Error('timeout waiting for condition: ' + fn.toString().slice(0, 120));
}
const fixture = name => fs.readFileSync(path.join(FIX, name), 'utf8');

// DLC table reader: returns {summary, heads:[{name,count}], rows:{id:[cell per person]}, status}
function readDlcTable(document) {
  const host = document.getElementById('sf_dlc21'); if (!host) return null;
  const root = host.shadowRoot, table = root.querySelector('table'); if (!table) return null;
  const heads = [...table.tHead.rows[0].cells].slice(1).map(th => ({ name: th.querySelector('span').textContent, count: th.querySelector('small').textContent }));
  const rows = {};
  for (const tr of table.tBodies[0].rows) {
    const a = tr.cells[0].querySelector('a'); const id = a ? Number(a.getAttribute('href').match(/\d+/)[0]) : 'base';
    rows[id] = [...tr.cells].slice(1).map(td => td.querySelector('svg')?.getAttribute('data-sf-icon') || td.textContent);
  }
  return { summary: root.querySelector('summary span').textContent, heads, rows, status: [...root.querySelectorAll('footer')].map(f => f.textContent) };
}

module.exports = { ROOT, STORE_JS, PLUGIN_JS, USERSCRIPT, pb, SID, ACC, storePage, clientPlugin, until, fixture, readDlcTable, storeSource, JSDOM };
