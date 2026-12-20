'use strict';
// Regression tests for the defects fixed in this repo (each red on v2.7, green after its fix commit).
const assert = require('node:assert/strict');
const { storePage, until, fixture, readDlcTable, SID } = require('./harness.cjs');
const FO = [435870, 480630, 3868650, 435880, 435881, 490650, 404090, 480631];
const lines = host => Object.fromEntries([...host.shadowRoot.querySelectorAll('.line')].map(l => [l.querySelector('span').textContent.replace(/ \((you|ти|ты)\)/, ''), [l.querySelector('em').textContent, l.lastChild.textContent]]));

(async () => {
  // SF-03: Ukrainian note for unconfirmed package contents said "price ranges overlap" (wrong meaning).
  {
    const p = storePage({ html: fixture('app_377160.html'), url: 'https://store.steampowered.com/app/377160/', fam: { members: [SID.A, SID.B], library: [] }, prefs: { lang: 'uk' } });
    p.t.checked261.set(p.t.key261(SID.A, SID.B, 377160), FO);
    const { node, o } = [...p.t.offers(p.document, 377160)].find(x => x.o.id === 24386);
    const d = { members: [SID.A, SID.B], games: { 489830: { o: [SID.B], type: 1 }, 377160: { o: [SID.B], type: 1 } }, people: {} };
    const text = p.t.comparison(p.t.personalize(node, o, { apps: new Set(), packs: new Set() }), d, SID.A, 377160, null).shadowRoot.textContent;
    assert.doesNotMatch(text, /Діапазони цін перетинаються/, 'SF-03');
    assert.match(text, /Підтверджено не всі позиції пакунка/, 'SF-03');
    console.log('PASS SF-03 UK note matches RU/EN meaning');

    // SF-04: bundle item names on a game page fell back to "App <first app id>" (App 3868650 = Creations Bundle)
    // for the Fallout 4 Anniversary Edition package; Steam lists the package names in the bundle block.
    const caption = lines(p.t.comparison(p.t.personalize(node, o, { apps: new Set(), packs: new Set() }), { ...d, people: { [SID.B]: { n: 'B' } } }, SID.A, 377160, null)).B[0];
    assert.doesNotMatch(caption, /App 3868650|App 489830/, 'SF-04: ' + caption);
    assert.match(caption, /Fallout 4 - Anniversary Edition 9\/9/);
    console.log('PASS SF-04 bundle items named by Steam package titles: ' + caption);
  }

  // SF-05: "Clear game codes" threw when storage is blocked (removeItem outside try).
  {
    const fam = { members: [SID.A, SID.B], library: [{ appid: 377160, owners: [SID.B], name: 'Fallout 4' }], wishlists: {} };
    const p = storePage({ html: fixture('app_377160.html'), url: 'https://store.steampowered.com/app/377160/', fam,
      beforeScript: w => w.localStorage.setItem('sf261.' + SID.A + '.' + SID.B + '.377160', JSON.stringify({ at: Date.now(), ids: [404090] })) });
    await until(() => readDlcTable(p.document)?.status.some(s => /Friends|OwnedGames/.test(s)), 15000);
    const root = p.document.getElementById('sf_dlc21').shadowRoot;
    const btn = [...root.querySelectorAll('button')].find(b => b.textContent === 'Clear game codes');
    assert.ok(btn, 'clear button present');
    p.window.Storage.prototype.removeItem = function () { throw new p.window.DOMException('blocked', 'SecurityError'); };
    assert.doesNotThrow(() => btn.onclick(), 'SF-05');
    console.log('PASS SF-05 clear codes survives blocked storage');
  }
  process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
