#!/usr/bin/env bash
# OddityAgent: confirm the fork's changes are still in place, typically after merging a new OpenCode release.
# Each line is a file and a piece of text that must still be in it. If upstream rewrote one of these files,
# the merge can drop a change silently; this catches it before you build.
set -uo pipefail

cd "$(git rev-parse --show-toplevel)"

missing=0
check() {
  local file=$1 needle=$2 why=$3
  if ! grep -qF -- "$needle" "$file" 2>/dev/null; then
    echo "  MISSING  $why"
    echo "           expected in $file: $needle"
    missing=$((missing + 1))
  fi
}

echo "Checking OddityAgent changes..."

# Local models only, never stopped
check packages/core/src/effect/local-inference-policy.ts "isLocalInferenceURL" "model requests limited to local/private addresses"
check packages/core/src/effect/app-node-platform.ts "localInferenceOnly" "model request blocker wired in"
check packages/core/src/effect/websocket-constructor.ts "public WebSocket endpoint blocked" "WebSocket blocker"
check packages/core/src/plugin/internal.ts "OddityAgent.builtin(pre)" "only local provider plugins run"
check packages/core/src/models-dev.ts "Effect.map(localCatalog)" "only local providers offered"
check packages/core/src/plugin/provider/local.ts "headerTimeout: false" "no timeouts for local models"
check packages/core/src/plugin/provider/strata.ts "tools: item.tools ?? true" "Strata models get tools"
check packages/core/src/plugin/provider/strata.ts "10.0.0.60:8080" "Strata defaults to the Dell"

# Own identity, so it runs beside OpenCode and never turns back into it
check packages/util/src/global.ts 'const app = "oddityagent"' "own data and config folders"
check packages/client/src/service-probe.ts '"oddityagent", "service.json"' "app finds its own background service"
check packages/desktop/src/main/service/background-service.ts '"oddityagent",' "app finds its own local service"
check packages/script/src/index.ts 'return "dev"' "builds as the dev channel on any branch"
check packages/cli/src/services/service-config.ts "return 0xc0ee" "own service port 49390"
check packages/desktop/script/build.ts "never bundle upstream's published CLI" "app bundles this fork's server"
check packages/gui-plugins/src/updater/main.ts "const enabled = false" "app auto-update off"
check packages/desktop/electron-builder.config.ts 'productName: "OddityAgent"' "app name"
check packages/desktop/src/main/identity.ts 'dev: "com.oddityshop.oddityagent"' "app ID"

# Settings page and branding
check packages/app/src/settings/providers/providers.tsx "<StrataSettings />" "Strata settings page"
check packages/app/src/settings/providers/providers.tsx 'item.id !== "strata"' "Strata configured in one place only"
check packages/core/src/plugin/provider/strata.ts "flatMap(parse)" "lenient Strata model list"
check packages/core/src/config.ts "patch.strata" "server saves Strata settings"
check packages/schema/src/config.ts "StrataPatch" "Strata settings API"
check packages/client/src/promise/generated/client.ts 'strata: input["strata"]' "client sends Strata settings (run bun run generate in packages/client)"
check packages/app/src/new-session/view.tsx "<BrandLogo" "OddityAgent logo on the home screen"
check packages/app/src/servers/connect/screen.tsx "<BrandWordmark" "OddityAgent logo on the connect screen"
check packages/desktop/src/renderer/startup/splash.tsx "<BrandWordmark" "OddityAgent logo on the loading screen"
check packages/app/src/shell/errors/error.tsx "<BrandLogo" "OddityAgent logo on the error screen"
check packages/app/src/settings/about/about.tsx "<BrandLogo" "OddityAgent logo in About"
check packages/desktop/src/main/windows/early.ts 'title: "OddityAgent"' "window title"
check packages/desktop/electron-builder.config.ts "NSLocalNetworkUsageDescription" "macOS local network permission prompt"

if [ "$missing" -gt 0 ]; then
  echo
  echo "$missing OddityAgent change(s) are missing. Re-apply them before building (see ODDITY.md)."
  exit 1
fi
echo "All OddityAgent changes are in place."

if command -v bun >/dev/null 2>&1 && [ -d node_modules ]; then
  echo "Running the local-only tests..."
  (cd packages/core && bun test test/local-inference-policy.test.ts test/oddity-plugins.test.ts) || exit 1
fi

echo
echo "Next, build:"
echo "  bun install"
echo "  (cd packages/client && bun run generate)"
echo "  (cd packages/cli && rm -rf dist && bun run build -- --single)"
echo "  (cd packages/desktop && bun run build && bun run pack)"
echo "  script/oddity-sign-mac.sh"
