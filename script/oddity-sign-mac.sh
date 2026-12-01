#!/usr/bin/env bash
# OddityAgent: sign the built Mac app with your own Apple certificate, so macOS gives it a stable identity.
#
#   script/oddity-sign-mac.sh            signs dist/desktop/OddityAgent.app (unpacking the .app.tar if needed)
#   script/oddity-sign-mac.sh path.app   signs another copy
#
# Without this the app is only signed ad hoc, and macOS silently refuses it (and the server it starts) access to
# other computers on your network: "Can't reach 10.0.0.60 (EHOSTUNREACH)". Signed, macOS asks once and remembers.
# It uses a "Developer ID Application" certificate if you have one, otherwise your "Apple Development" one (the
# certificate Xcode makes for building iPhone apps). It signs the same way OpenCode's releases do
# (.github/release/sign-desktop-macos.sh), without notarizing, which only matters for giving the app to others.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
entitlements=.github/release/entitlements
app=${1:-dist/desktop/OddityAgent.app}

if [ ! -d "$app" ] && [ -f dist/desktop/oddityagent-mac-arm64.app.tar ] && [ $# -eq 0 ]; then
  echo "Unpacking dist/desktop/oddityagent-mac-arm64.app.tar..."
  tar -xf dist/desktop/oddityagent-mac-arm64.app.tar -C dist/desktop
fi
[ -d "$app" ] || { echo "No app at $app. Build it first (see ODDITY.md)." >&2; exit 1; }

identities=$(security find-identity -v -p codesigning)
identity=$(printf '%s\n' "$identities" | sed -n 's/.*"\(Developer ID Application:.*\)"/\1/p' | head -n 1)
[ -n "$identity" ] || identity=$(printf '%s\n' "$identities" | sed -n 's/.*"\(Apple Development:.*\)"/\1/p' | head -n 1)
if [ -z "$identity" ]; then
  echo "No Apple signing certificate found in your keychain." >&2
  echo "Make one in Xcode: Settings > Accounts > your Apple ID > Manage Certificates > + > Apple Development." >&2
  exit 1
fi
echo "Signing with: $identity"

sign() {
  codesign --force --timestamp=none --options runtime --entitlements "$2" --sign "$identity" "$1"
}

# Every nested Mach-O file and bundle, deepest first, then the app itself.
list=$(mktemp)
{
  find "$app/Contents" -type f -print0 | while IFS= read -r -d '' file; do
    case "$(file -b --mime-type "$file")" in application/x-mach-binary*) printf '%s\n' "$file" ;; esac
  done
  find "$app/Contents" -type d \( -name '*.app' -o -name '*.framework' \) -print
} | awk -F/ '{ print NF "\t" $0 }' | sort -t "$(printf '\t')" -k1,1nr | cut -f2- > "$list"

echo "Signing $(wc -l < "$list" | tr -d ' ') items..."
while IFS= read -r item; do
  if [ "$item" = "$app/Contents/Resources/opencode-cli" ]; then
    sign "$item" "$entitlements/desktop-cli.plist"
  else
    sign "$item" "$entitlements/desktop.plist"
  fi
done < "$list"
sign "$app" "$entitlements/desktop.plist"
codesign --verify --deep --strict "$app"
rm -f "$list"

# The app runs a copy of its server from ~/Library/Application Support/<app ID>/cli and reuses it while the version
# matches, so an unsigned copy from an earlier build would keep running. Stop it and drop the copies; the app
# copies the signed server again on its next start.
pkill -f "OddityAgent.app" 2>/dev/null || true
pkill -f "com.oddityshop.oddityagent/cli" 2>/dev/null || true
pkill -f "ai.opencode.desktop.dev/cli" 2>/dev/null || true
pkill -f "cli-darwin-arm64/bin/opencode" 2>/dev/null || true
rm -rf "$HOME/Library/Application Support/com.oddityshop.oddityagent/cli" "$HOME/Library/Application Support/ai.opencode.desktop.dev/cli"

echo
echo "Signed. Open $app and send a message."
echo "When macOS asks to let OddityAgent find devices on your local network, click Allow."
