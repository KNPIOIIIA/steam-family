# Installing Steam Family

## Windows: Steam client with Millennium

Package: `SteamFamily-Millennium.zip` (library plugin 2.6.3 and store theme 2.7.0).

1. Open the Steam install folder, the one that contains `Steam.exe`. Exit Steam completely: Steam > Exit.
2. If you are updating, move the old `SteamFamily` and `family-organizer` folders out of the themes and plugins folders as a backup.
3. Extract the `steamui` and `millennium` folders from the zip into the Steam folder, merging folders. Do not delete the existing `steamui` and `millennium` folders.
4. Check the file locations relative to `Steam.exe`:
   ```
   steamui/skins/SteamFamily/skin.json
   millennium/plugins/family-organizer/plugin.json
   millennium/plugins/family-organizer/.millennium/Dist/index.js
   ```
   If your Millennium uses other paths, open Themes and Plugins > Browse local files and copy the whole `SteamFamily` and `family-organizer` folders there.
5. Start Steam. In Millennium > Themes enable **Steam Family**; in Millennium > Plugins enable **Steam Family Organizer**. Allow JavaScript for themes in Millennium > General. Restart Steam.

### Using it

- In the Steam library click **Family** or press **Alt + Shift + L**. This opens Wishlist > Library. If Steam opens the normal wishlist instead, choose **Library** by hand and check the theme version.
- In the store, the Steam Family gear > **Family button** sets which tab opens first. The normal Wishlist entry stays as it is.
- Right-click **Family** in the library for badge and client language settings. Avatars on covers and next to **Play** open the member's profile.
- The Family tab shows games available to the family according to the store. Select several members and choose **All selected owners** or **Any selected owner**. The counter includes every visible family copy, including copies in use. The game title opens the store page; **View in Library** opens the game in the client.
- DLC check: update both folders. Open a game's store page in the client; the data-source statistics are under the DLC table. **Alt + Shift + F** in the library shows the state of the link to the store.
- Since plugin 2.6.3, updating the `SteamFamily` theme alone is enough. To compare editions, click **Compare** above an edition. Prices count only the items Steam lists explicitly.

### Uninstall

Disable the theme and the plugin in Millennium and restart Steam. To remove the files, move the `SteamFamily` and `family-organizer` folders out of the Steam folder.

## Any browser: userscript

1. Install a userscript manager, for example Tampermonkey or Violentmonkey.
2. Open `steam-family.user.js`. The manager shows an install page; confirm it.
3. Sign in on store.steampowered.com and open a game page.

Other members' wishlists show only if their profile privacy allows it (Profile > Privacy settings > Wishlist).
