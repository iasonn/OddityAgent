#!/usr/bin/env bash
# OddityAgent: bring in a newer OpenCode release and check that the fork's changes survived.
#
#   script/oddity-update.sh            merge the newest upstream release tag (v*)
#   script/oddity-update.sh v2.5.0     merge a specific tag, branch or commit
#
# It merges (never rebases), so nothing needs force-pushing and your history stays intact.
# See ODDITY.md for what the fork changes and how to resolve a conflict.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

branch=$(git branch --show-current)
if [ -z "$branch" ] || [ "$branch" = "dev" ]; then
  echo "Switch to your OddityAgent branch first (git checkout oddity)." >&2
  exit 1
fi
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "You have uncommitted changes. Commit or stash them first." >&2
  exit 1
fi
if ! git remote get-url upstream >/dev/null 2>&1; then
  git remote add upstream https://github.com/anomalyco/opencode.git
fi

echo "Fetching OpenCode releases..."
git fetch upstream --tags --quiet
git fetch upstream dev --quiet

target=${1:-$(git tag -l 'v[0-9]*' --sort=-v:refname | grep -v -- '-' | head -1)}
if [ -z "$target" ]; then
  echo "No upstream release tags found; pass a tag or use upstream/dev." >&2
  exit 1
fi
if git merge-base --is-ancestor "$target" HEAD; then
  echo "Already up to date with $target."
  exit 0
fi

echo "Merging $target into $branch..."
if ! git merge --no-edit -m "chore: merge OpenCode $target into OddityAgent" "$target"; then
  echo
  echo "Merge conflicts in:"
  git diff --name-only --diff-filter=U | sed 's/^/  /'
  echo
  echo "Resolve them keeping the lines marked 'OddityAgent', then run:"
  echo "  git add -A && git commit --no-edit && script/oddity-check.sh"
  echo "Or undo the whole update with: git merge --abort"
  exit 1
fi

exec "$(dirname "$0")/oddity-check.sh"
