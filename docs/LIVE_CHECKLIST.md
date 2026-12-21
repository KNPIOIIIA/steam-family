# Live check on Windows with Millennium (10 to 15 minutes)

For a real signed-in Steam client in a real Steam Family. Everything here was tested only with recorded Steam answers and a sample family, so this pass is what confirms it on a live client. Write the result of each line (OK, or what you saw plus a screenshot) into an issue or reply to the release.

Before you start: Steam client with Millennium, Steam Family 2.7.2 installed from `SteamFamily-Millennium-2.7.2.zip` ([INSTALL.md](INSTALL.md)), theme **Steam Family** and plugin **Steam Family Organizer** enabled, Steam restarted. Note the Steam client build date and the Millennium version.

## 1. Version (1 minute)

- [ ] Millennium > Themes shows **Steam Family 2.7.2**; Millennium > Plugins shows **Steam Family Organizer 2.6.3**, enabled.

## 2. Family library count: three places agree (3 minutes)

- [ ] Library > **Family** (or Alt + Shift + L) opens Wishlist > Library. Write down "Shareable games" at the top.
- [ ] Alt + Shift + F in the library: write down the family game count in the diagnostic panel.
- [ ] Steam's own Family Library section in the client library: write down its count.
- [ ] Open the store page of one game a family member owns and you do not: the panel shows that member under **Copies** and the same number of copies as the Family tab shows for that game.
- [ ] If the three counts differ, note all three and which games are missing (the Family tab counts every visible family copy, including copies in use).

## 3. Badges with a real family (2 minutes)

- [ ] Store search (Top Sellers) and the store front page: games a member owns show **In family · N**, games on someone's wishlist show **Wanted · N**.
- [ ] Hover a badge: the names match who really owns or wants the game.
- [ ] A game nobody in the family has shows no badge.

## 4. Prices in a non-English store (3 minutes)

Switch the store language to one other than English (Steam > Settings > Interface, or the store's language menu), then:

- [ ] A game with editions (for example ELDEN RING): **Compare** above an edition shows prices in the same format as Steam's own price next to it (symbol side, spaces, comma or dot, decimals).
- [ ] A game with a bundle (for example Devil May Cry 5, "Devil May Cry Franchise Pack"): the bundle price for each member uses the same format; your own line is your real price.
- [ ] A game you can buy as a gift: "Purchase as a gift" is detected and its price is shown (until now checked for English and Russian store pages only, audit SF-08).

## 5. Loading, error and empty states (3 minutes)

- [ ] Loading: on a game page right after opening, the panel shows a loading line, then the result; nothing jumps over Steam's own buy box.
- [ ] Second visit: open the same game page again within 10 minutes; the panel appears at once (cached). The panel's Refresh button reloads it.
- [ ] Error: go offline (disconnect the network) and press Refresh in the panel; a readable error appears, no endless spinner. Reconnect and Refresh again: it recovers.
- [ ] Empty: a game nobody in the family owns or wants shows that plainly, without an empty table.
- [ ] A game with more than 200 DLC (for example Rocksmith 2014): the DLC table says "200 shown of" the real total.

## 6. Library plugin (1 minute)

- [ ] The Family Library section of the client library is split into groups by owner, and each group collapses.
- [ ] Right-click **Family**: badge and language settings open.

Result: send the list with OK or a note per line, Steam client build, Millennium version and Windows version.
