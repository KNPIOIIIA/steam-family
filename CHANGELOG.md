# Changelog

Newest first. Entries before this repository existed are reconstructed from the shipped files and their install notes and record only what those files show. Versions between 1.1 and 2.6.3 shipped without notes that survived.

## 2.7.2

- Prices follow Steam's own format for each currency: symbol side, spacing, decimal mark and fraction digits ("$19.99", "59,90€", "R$ 59,90", "1 991₴", "¥ 1,980"). Tests cover USD, EUR, BRL, UAH, RUB and JPY.
- Fewer store requests: at most 3 in flight, starts at least 250 ms apart. Answers are cached for 10 minutes per signed-in SteamID in the tab; Refresh clears the cache. A 429 answer waits for Retry-After (or 2 s, then 4 s) and is retried twice; a wait over a minute is not retried.
- On games with more than 200 DLC the DLC table says how many Steam lists in total ("200 shown of 758") instead of "of 200".
- Release files carry the version: `SteamFamily-Millennium-2.7.2.zip`, `steam-family-2.7.2.user.js`.
- README and install notes say which platforms run what (Windows and Linux with Millennium, the userscript in desktop browsers on macOS and Steam Deck desktop mode; not the macOS Steam client or Deck gaming mode).
- Screenshots re-rendered from this version, with 2x versions in `docs/images/hd/`. Manual check list for a live client: `docs/LIVE_CHECKLIST.md`.

## 2.7.1

- Prices keep the currency symbol on the side Steam shows it ("$19.99", not "19.99 $").
- Bundle items are named by Steam's package titles instead of "App <id>".
- Ukrainian note for unconfirmed package contents now says the same as the English and Russian ones.
- "Clear game codes" no longer fails when the browser blocks storage.
- Plugin README credits the upstream project and drops stale notes.
- Test suite added (`npm test`), with recorded Steam responses.

## 2.7.0

- Release package: theme `SteamFamily` 2.7.0, library plugin `family-organizer` 2.6.3, userscript 2.7.0.
- Theme and userscript run on store game, bundle, search, sale, wishlist, specials, category, tags, genre, explore and festival pages and the store front page.
- Edition comparison: a "Compare" button above each edition. Prices count only the items Steam lists explicitly.
- Automatic DLC check on game pages, with data-source statistics under the DLC table. Needs both the theme and the plugin installed.
- Upgrading from plugin 2.6.3 needs only the theme updated.

## 2.6.3 (library plugin)

- `family-organizer` 2.6.3: a "Family" entry in the Steam library and the Alt + Shift + L shortcut open the Family tab (Wishlist > Library).
- Right-click on "Family" opens badge and client language settings. Languages: Russian, English, Ukrainian.
- Alt + Shift + F shows the state of the link to the store.

## 1.1

- Panel on store game pages showing who in the family owns the game and who has it on their wishlist.
- Shipped as a Millennium theme and a userscript. No API key: uses the signed-in Steam session.
