# Audit, 21.12.2026

An independent pass over version 2.7.0 before this repository was published, with statuses updated for 2.7.2. Everything below was checked without a live Steam client; items that need one are marked.

## Summary

- No defect that could lead to a wrong purchase, leak data between accounts, crash or hang was found.
- No `innerHTML` or `eval` anywhere; hostile game or member names render as plain text (tested).
- The plugin-to-theme bridge rejects a wrong account, nonce, page or origin, oversized messages and replies during page load (12 negative tests).
- Every cache key carries the viewer's SteamID.
- Counts and prices match Steam's public data for the cases below.

## Numbers checked against Steam

Recorded from public store endpoints with Ukrainian prices (`tests/fixtures/`).

| Case | Result |
| --- | --- |
| Fallout 4 editions: GOTY 7 items 299 ₴, Anniversary 9 items 899 ₴, Upgrade 8 items 719 ₴, base 87 ₴ | Every count and price matches |
| Cheapest route from an empty library | 806 ₴, saving 93 ₴; a brute-force check agrees on 400 random cases |
| Cheapest route with only the Creations Bundle missing | 359 ₴, saving 540 ₴ |
| Fallout Franchise bundle, two members | Own price kept for the viewer, estimate for the other, list price never shown as personal |
| PAYDAY 2, two copies with 74 and 32 overlapping DLC | 74 unique, not 106 |

## Findings

| ID | Severity | Where | Finding | Status |
| --- | --- | --- | --- | --- |
| SF-01 | Low | `family270.js` `money()` | Currency symbol on the wrong side | Fixed in 2.7.1; full Steam format per currency (spacing, decimal mark, fraction digits) in 2.7.2 |
| SF-02 | Medium | `family270.js` DLC table | Steam's game page lists at most 200 DLC, so games with more (Rocksmith 2014 has 758) show "X of 200" | Fixed in 2.7.2: "200 shown of 758" (test `t_load.cjs`) |
| SF-03 | Low | `family270.js` | Ukrainian note had a different meaning from EN and RU | Fixed in 2.7.1 |
| SF-04 | Low | `family270.js` bundles | Items labelled "App <id>" instead of package titles | Fixed in 2.7.1 |
| SF-05 | Low | `family270.js` settings | "Clear game codes" threw when storage is blocked | Fixed in 2.7.1 |
| SF-06 | Low | plugin `README.md` | Stale version and language notes, no upstream credit | Fixed in 2.7.1 |
| SF-07 | Low | plugin `index.js` | Library group labels and the diagnostic panel are Russian only | Open |
| SF-08 | Medium | `family270.js` | "Purchase as a gift" is detected in English and Russian store pages only | Needs a live client |
| SF-09 | Medium | `family270.js` | One game page can send up to 29 store requests, 20 of them back to back, without a cache or Retry-After handling | Fixed in 2.7.2: 10-minute cache per SteamID, at most 3 requests in flight 250 ms apart, 429 with Retry-After and backoff (test `t_load.cjs`: second view of the same page sends 1 request instead of 28) |
| SF-10 | Low | `family270.js` | Base-game price for "base + upgrade" is found only for EN, RU and UK store titles | Open |
| SF-11 | Low | plugin `index.js` | Bridge message listeners are never removed (no wrong data, only memory) | Open |

## Not covered

The Steam client itself, Millennium library screens, wishlist and search badges with a real family, and gift prices. These need a manual pass on a signed-in client: [LIVE_CHECKLIST.md](LIVE_CHECKLIST.md). The userscript was checked on live Steam pages in Chromium and Firefox on Linux with a sample family.
