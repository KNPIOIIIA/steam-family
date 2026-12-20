# Contributing

Issues and pull requests are welcome.

## Before you open an issue

- Search existing issues first.
- Check that the problem happens with only Steam Family enabled (no other Millennium themes or plugins, no other userscripts on the store).
- Include the Steam client version, the Millennium version, and the theme, plugin or userscript version (shown in Millennium, or in the `@version` line of the userscript).

## Pull requests

- Keep a pull request to one change.
- Describe why the change is needed and how you tested it: which part (theme, plugin, userscript), which Steam and Millennium versions, which pages.
- There is no build step: edit the shipped files under `steamui/`, `millennium/` and `userscript/` directly.
- The theme script (`steamui/skins/SteamFamily/family270.js`) and the userscript share the same code. A fix in one usually belongs in the other.
- Run `node millennium/plugins/family-organizer/test.cjs` if you touch the plugin.
- Keep the privacy properties: no requests outside Steam's own domains, no telemetry, no backend.
- Please write and test the change yourself. Reports and patches that were not reproduced or tested by the author will be closed.

By submitting a contribution you agree that it is licensed under the license of the files you change (see LICENSE and NOTICE).
