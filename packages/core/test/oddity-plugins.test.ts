import { expect, test } from "bun:test"
import { OddityAgent } from "../src/plugin/oddity"
import { ProviderPlugins } from "../src/plugin/provider"
import { WebSearchPlugins } from "../src/plugin/websearch/index"

test("runs only local providers, with Strata, from upstream's unchanged lists", () => {
  const ids = OddityAgent.builtin([...ProviderPlugins, ...WebSearchPlugins]).map((plugin) => plugin.id)
  expect(ids.toSorted()).toEqual(
    ["opencode.provider.lmstudio", "opencode.provider.ollama", "opencode.provider.vllm", "oddityagent.provider.strata"].toSorted(),
  )
})
