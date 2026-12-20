# Steam Family

A community extension that shows, on Steam store pages and in the Steam client, which members of your Steam Family own a game or have it on their wishlist.

It ships in two forms that share one code base:

- a [Millennium](https://steambrew.app/) theme for the Steam client on Windows, plus a small library plugin;
- a userscript for store.steampowered.com in any desktop browser with a userscript manager.

![The Steam Family panel on a game page](docs/images/store-page-ownership.png)

<table>
<tr>
<td width="50%"><img src="docs/images/store-badges.png" alt="Family badges on store cards"><br><sub>Badges on store and search cards</sub></td>
<td width="50%"><img src="docs/images/bundle-prices.png" alt="Bundle price for each member"><br><sub>Bundle price for each member</sub></td>
</tr>
<tr>
<td><img src="docs/images/family-wishlist.png" alt="Family wishlist"><br><sub>Family wishlist</sub></td>
<td><img src="docs/images/family-library.png" alt="Family library"><br><sub>Family library with member filter</sub></td>
</tr>
<tr>
<td><img src="docs/images/edition-comparison.png" alt="Edition comparison"><br><sub>Edition comparison</sub></td>
<td><img src="docs/images/settings.png" alt="Settings"><br><sub>Settings</sub></td>
</tr>
</table>

<sub>Real Steam store pages with the extension; the family members shown are sample data.</sub>

## Features

Store (theme and userscript):

- Family badges on store cards and game pages: who in the family owns the game and who has it on their wishlist.
- A Family tab with views for the family library, the family wishlist, shared interests, family members and games to play together. Filter by several members with "All selected owners" or "Any selected owner".
- Marks games that cannot be shared through Steam Families.
- DLC table on game pages showing which DLC the family already has.
- Edition comparison ("Compare editions") and bundle prices, counting only the items Steam lists explicitly.
- Option to hide owned games in the family wishlist.
- Settings panel: interface language (English, Russian, Ukrainian, or match Steam) and colour theme (match store, Steam Classic, Graphite, Violet).

Library (Millennium plugin `family-organizer`):

- Adds a "Family" entry to the Steam library that opens the Family tab. Shortcut: **Alt + Shift + L**.
- Splits the Steam Families section of the library into collapsible groups by owner.
- **Alt + Shift + F** shows a diagnostic panel with counts and the state of the link to the store.

## Install

Short version below. Full steps, including updating from an older version: [docs/INSTALL.md](docs/INSTALL.md) ([на русском](docs/INSTALL.ru.md)).

### Windows, Steam client (Millennium)

1. Install [Millennium](https://steambrew.app/) and exit Steam completely (Steam > Exit).
2. Download `SteamFamily-Millennium.zip` from the release and extract the `steamui` and `millennium` folders into the Steam install folder (the one with `Steam.exe`), merging with the existing folders.
3. Start Steam. In Millennium > Themes enable **Steam Family**; in Millennium > Plugins enable **Steam Family Organizer**; allow JavaScript for themes in Millennium > General. Restart Steam.

### Any browser (userscript)

1. Install a userscript manager such as [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Open `steam-family.user.js` from the release; the manager offers to install it.
3. Sign in on store.steampowered.com and open any game page.

The library plugin needs the Steam client and is not part of the userscript.

## Privacy

- Runs locally, in the Steam client or in your browser, using your own signed-in Steam session.
- No backend, no API key, no telemetry, no analytics.
- Network requests go only to Steam: the store's own endpoints on store.steampowered.com, and images from Steam's CDN (steamstatic.com).
- Settings and cached data stay in the browser's local storage on your machine.
- Other members' wishlists are visible only if their privacy settings allow it.

## Compatibility

| Part | Version | Runs in |
| --- | --- | --- |
| Theme `SteamFamily` | 2.7.1 | Steam client on Windows with Millennium |
| Plugin `family-organizer` | 2.6.3 | Steam client on Windows with Millennium |
| Userscript | 2.7.1 | Desktop browsers with a userscript manager |

Install steps and testing so far cover Windows only. Millennium also runs on Linux, but this extension has not been checked there. The Steam client on macOS does not support Millennium; use the userscript.

## Known limits

- The extension relies on Steam's internal interfaces and page markup. A Steam or Millennium update can break it until the code is updated.
- Data comes from what the store returns for your session; private profiles or wishlists are not shown.
- A game with several family copies is grouped under the account Steam reports for it.
- Prices count only items Steam lists explicitly for an edition or bundle; some prices may be unavailable.

## Development

There is no build step. The files under `steamui/`, `millennium/` and `userscript/` are the shipped files.

```
npm install          # jsdom, for the tests only
npm test             # 9 suites: units, bundles, editions, DLC, limits, views, plugin bridge, regressions
scripts/package.sh   # release files into dist/
```

The tests load the shipped files into jsdom with Steam's responses recorded from public store endpoints (`tests/fixtures/`, prices in UAH, 21.12.2026). No network is used. Results of the last audit: [docs/AUDIT.md](docs/AUDIT.md).

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: [SECURITY.md](SECURITY.md).

## Credits

- Andrei Zhaliaznou ([AnZh-repos](https://github.com/AnZh-repos)), main developer
- Kiryl Patachyts

The library plugin is based on [Steam Family Organizer](https://github.com/Haticube/steam-family-organizer) by Haticube (MIT) and modified for this project; its notice is kept in [NOTICE](NOTICE).

## License

MIT, see [LICENSE](LICENSE). The plugin in `millennium/plugins/family-organizer/` is under its own [LICENSE](millennium/plugins/family-organizer/LICENSE).

Steam and the Steam logo are trademarks of Valve Corporation. This is an independent community project, not affiliated with or endorsed by Valve.
