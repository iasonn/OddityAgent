# OddityAgent — handoff (Nov 30, 2026)

Read this first, then `ODDITY.md` (what the fork changes and how to update it).

## Where things stand
- **Build from the `oddity` branch.** It's OpenCode v2.4.3 plus every OddityAgent change. `oddity-2.4.3` is the same snapshot.
- `dev` (the GitHub default branch) is a plain mirror of upstream OpenCode. Don't build from it, and don't commit to it.
- `local-only` is the first version of the fork (OpenCode 2.4.1). Its changes were carried forward into `oddity`. Kept only for reference.
- Done on `oddity`: local-models-only policy, Strata provider (default `10.0.0.60:8080`, the Dell), no timeouts on local models,
  own app identity and port (49390), branding, a **Settings → Providers → Strata** page (address, API key, default model),
  the upstream update script, and the TonkerCad/Replicator training kit in `training/tonkercad/`.

## Build it (on the Mac)
```bash
git checkout oddity
script/oddity-check.sh      # confirms every fork change is present and runs the local-only tests
bun install
(cd packages/client && bun run generate)
(cd packages/cli && rm -rf dist && bun run build -- --single)
(cd packages/desktop && bun run build && bun run pack)
```

## Next steps
1. Build and launch the app, open Settings → Providers → Strata and point it at the Dell. Confirm a chat works with Strata up,
   and that with Strata off nothing falls back to a cloud provider.
2. Hook up Replicator using `training/tonkercad/README.md` (MCP server config + skill), then run its smoke test.
3. Keep up with OpenCode: `script/oddity-update.sh` (merges the newest release, then runs the check).

## Known gaps
- **Pushing from the Mac:** Terminal isn't signed in to GitHub, so `git push` fails there. Fix once with
  `brew install gh && gh auth login` (choose HTTPS and browser login). After that, plain `git push` works.
- Optional: make `oddity` the default branch (GitHub → Settings → General → Default branch) so a fresh clone gets the fork, not upstream.
- This repo is **public**. Keep API keys and personal data in `~/.config/oddityagent/`, never in the repo.
