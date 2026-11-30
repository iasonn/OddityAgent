import { LMStudioPlugin } from "./provider/lmstudio.js"
import { OllamaPlugin } from "./provider/ollama.js"
import { StrataPlugin } from "./provider/strata.js"
import { VLLMPlugin } from "./provider/vllm.js"
import { ProviderPlugins } from "./provider.js"
import type { InternalPlugin } from "./internal.js"

export * as OddityAgent from "./oddity.js"

// OddityAgent: upstream's plugin lists in internal.ts and provider.ts stay exactly as upstream has them, so
// new OpenCode releases merge cleanly. This decides what runs: of upstream's provider plugins only the local
// ones, and none of the hosted catalog loaders, Console connection or web search providers. A provider that
// upstream adds later is switched off here automatically.
const keep: ReadonlySet<string> = new Set([LMStudioPlugin.id, OllamaPlugin.id, VLLMPlugin.id])

const off: ReadonlySet<string> = new Set([
  ...ProviderPlugins.filter((plugin) => !keep.has(plugin.id)).map((plugin) => plugin.id),
  "opencode.provider.dynamic",
  "opencode.provider.opencode",
])

/** Upstream's built-in plugins that OddityAgent runs, plus its own Strata provider. */
export const builtin = (plugins: readonly InternalPlugin[]) => [
  ...plugins.filter((plugin) => !off.has(plugin.id) && !plugin.id.startsWith("opencode.websearch.")),
  ...(plugins.some((plugin) => plugin.id === OllamaPlugin.id) ? [StrataPlugin] : []),
]
