#!/bin/sh
# Builds the release files into dist/:
#   dist/SteamFamily-Millennium-<version>.zip  steamui/ and millennium/ folders, extracted into the Steam folder
#   dist/steam-family-<version>.user.js        userscript for a browser userscript manager
#   dist/SHA256SUMS
# <version> is the theme version in skin.json; the userscript @version must match it.
set -eu

root=$(cd "$(dirname "$0")/.." && pwd)
dist="$root/dist"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

theme=steamui/skins/SteamFamily
plugin=millennium/plugins/family-organizer

for f in "$theme/skin.json" "$plugin/plugin.json" "$plugin/.millennium/Dist/index.js" userscript/steam-family.user.js; do
  [ -f "$root/$f" ] || { echo "missing: $f" >&2; exit 1; }
done

theme_v=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$root/$theme/skin.json")
plugin_v=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$root/$plugin/plugin.json")
script_v=$(sed -n 's|^// @version *||p' "$root/userscript/steam-family.user.js")
[ "$theme_v" = "$script_v" ] || { echo "version mismatch: theme $theme_v, userscript $script_v" >&2; exit 1; }
zip_name="SteamFamily-Millennium-$theme_v.zip"
js_name="steam-family-$theme_v.user.js"

mkdir -p "$stage/steamui/skins" "$stage/millennium/plugins" "$dist"
cp -R "$root/$theme" "$stage/steamui/skins/"
cp -R "$root/$plugin" "$stage/millennium/plugins/"
# The theme folder has no licence file of its own; ship the top-level one with it.
cp "$root/LICENSE" "$root/NOTICE" "$stage/$theme/"

# Fixed timestamps and sorted entries make the zip reproducible.
find "$stage" -exec touch -t 202601010000 {} +
rm -f "$dist"/SteamFamily-Millennium*.zip "$dist"/steam-family*.user.js "$dist/SHA256SUMS"
(cd "$stage" && find steamui millennium -type f | LC_ALL=C sort | zip -X -q "$dist/$zip_name" -@)

cp "$root/userscript/steam-family.user.js" "$dist/$js_name"

(cd "$dist" && if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$zip_name" "$js_name"
else
  shasum -a 256 "$zip_name" "$js_name"
fi > SHA256SUMS)

echo "theme $theme_v, plugin $plugin_v, userscript $script_v"
cat "$dist/SHA256SUMS"
