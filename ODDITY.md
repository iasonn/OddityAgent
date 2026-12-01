# OddityAgent

OddityAgent is a fork of [OpenCode](https://github.com/anomalyco/opencode) for running local models
(Strata on the Dell, plus Ollama, LM Studio and vLLM) with nothing on OpenCode's side that can stop, meter or
reroute a session. It builds as its own Mac app and runs beside a normal OpenCode install.

## Branches

| Branch   | What it is                                                                 |
| -------- | -------------------------------------------------------------------------- |
| `oddity` | OddityAgent. Build from this one.                                          |
| `dev`    | A plain mirror of OpenCode's `dev`. Never commit to it.                    |
| `local-only` | The first version of the fork (OpenCode 2.4.1). Kept for reference.    |

## Updating to a new OpenCode release

```bash
git checkout oddity
script/oddity-update.sh          # newest OpenCode release; or: script/oddity-update.sh v2.5.0
```

The script fetches OpenCode's releases, merges the newest one into `oddity`, and then runs
`script/oddity-check.sh`, which confirms every change below is still in place and runs the local-only test.
It merges rather than rebases, so the update is one commit you can undo, and nothing needs force-pushing.

If the merge stops on conflicts, keep the lines marked `OddityAgent` (and upstream's other changes around
them), then `git add -A && git commit --no-edit && script/oddity-check.sh`. `git merge --abort` undoes the
whole update. Then build as usual (the check prints the commands).

## What the fork changes

Every change carries an `OddityAgent` comment so it stands out in diffs and conflicts. Most live in their
own files or in a line or two of an upstream file, which keeps merges small.

**Local models only, never stopped**

- Only Strata, Ollama, LM Studio and vLLM are offered; hosted providers, OpenCode Zen/Go and the Console are off.
- Model requests and WebSockets can only reach localhost or private IP addresses (`local-inference-policy.ts`).
- No header or chunk timeouts for local models; Strata models get tools unless the server says otherwise.
- No models.dev download, CLI self-update, telemetry or crash reporting.

**Its own app**

- Data, settings and service files live under `oddityagent` (`~/.config/oddityagent`, `~/.local/state/oddityagent`).
- Background service on port 49390 (OpenCode uses 49374), always built as the `dev` channel.
- The app bundles this fork's server, never downloads upstream's, and never auto-updates.
- Name, app ID (`com.oddityshop.oddityagent`), window titles and logo are OddityAgent's.

**Additions**

- Settings → Providers → **Strata (local models)**: server address, API key and default model.
- `packages/ui/src/brand/brand.tsx`: the OddityAgent wordmark. `script/brand-glyphs.py` regenerates its letters.

## Building

```bash
bun install
(cd packages/client && bun run generate)
(cd packages/cli && rm -rf dist && bun run build -- --single)
(cd packages/desktop && bun run build && bun run pack)
script/oddity-sign-mac.sh
```

Then open `dist/desktop/OddityAgent.app`. The signing step matters: unsigned, macOS silently blocks the app from
reaching Strata on the Dell (EHOSTUNREACH). Signed with your Apple certificate, macOS asks once and remembers.

## Settings

OddityAgent reads `~/.config/oddityagent/opencode.json`. The Strata page in Settings writes it for you.
