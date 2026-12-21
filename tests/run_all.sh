#!/usr/bin/env bash
# Runs every test against SF_ROOT (default: this repo). Usage: bash tests/run_all.sh  |  SF_ROOT=../work bash tests/run_all.sh
[ -n "$SF_ROOT" ] && export SF_ROOT="$(cd "$SF_ROOT" && pwd)"
cd "$(dirname "$0")"; fail=0
for t in t_units.cjs t_fallout_dlc.cjs t_payday.cjs t_bundles.cjs t_limits.cjs t_views.cjs t_plugin.cjs t_regress.cjs t_load.cjs; do
  [ -f "$t" ] || continue
  if out=$(timeout 180 node "$t" 2>&1); then echo "PASS $t"; else echo "FAIL $t: $(echo "$out" | grep -m1 -E 'Error|FAIL|expected' )"; fail=1; fi
done
root="${SF_ROOT:-..}"; (cd "$root/millennium/plugins/family-organizer" && timeout 60 node test.cjs >/dev/null 2>&1) && echo "PASS plugin test.cjs" || { echo "FAIL plugin test.cjs"; fail=1; }
exit $fail
