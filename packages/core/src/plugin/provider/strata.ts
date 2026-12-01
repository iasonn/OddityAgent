import { Effect, Schema } from "effect"
import { createLocalProviderPlugin } from "./local.js"

// OpenAI-compatible local inference on the Dell. Tools are on unless the server says otherwise;
// vision is off unless the server says otherwise.
//
// The model list is read leniently. llama.cpp-style servers add fields in their own shapes (capabilities as a
// list, null names, fractional context sizes, models under `models` as well as `data`), and a strict schema
// threw the whole list away over one of them, leaving the model menu empty.
const Response = Schema.Struct({
  data: Schema.optional(Schema.Array(Schema.Unknown)),
  models: Schema.optional(Schema.Array(Schema.Unknown)),
})

/** Strata serves one model family and accepts any model name. */
const FALLBACK = { id: "qwen3.8-flash-next", name: "Qwen3.8 Flash Next", context: 131072, vision: undefined, tools: undefined }

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined)

const flag = (capabilities: unknown, name: string) => {
  if (Array.isArray(capabilities)) return capabilities.includes(name) || undefined
  if (capabilities && typeof capabilities === "object" && name in capabilities) {
    const value = (capabilities as Record<string, unknown>)[name]
    return typeof value === "boolean" ? value : undefined
  }
  return undefined
}

const parse = (item: unknown) => {
  if (!item || typeof item !== "object") return []
  const record = item as Record<string, unknown>
  const id = text(record.id) ?? text(record.model) ?? text(record.name)
  if (!id) return []
  const meta = record.meta && typeof record.meta === "object" ? (record.meta as Record<string, unknown>) : {}
  const context = [record.context_length, record.max_context_length, meta.n_ctx, meta.n_ctx_train].find(
    (value) => typeof value === "number" && Number.isFinite(value) && value > 0,
  ) as number | undefined
  return [
    {
      id,
      name: text(record.name) ?? id,
      context: context === undefined ? undefined : Math.floor(context),
      vision: flag(record.capabilities, "vision") ?? flag(record.capabilities, "multimodal"),
      tools: flag(record.capabilities, "tools"),
    },
  ]
}

export const make = createLocalProviderPlugin({
  id: "oddityagent.provider.strata",
  providerID: "strata",
  name: "Strata",
  // The Dell that runs Strata; a `providers.strata.settings.baseURL` in config overrides it.
  origin: "http://10.0.0.60:8080",
  discover: (client) =>
    Effect.gen(function* () {
      const response = yield* client.getJson("/v1/models", Response).pipe(Effect.orElseSucceed(() => ({})))
      const models = [...(response.data ?? []), ...(response.models ?? [])].flatMap(parse)
      const unique = models.filter((model, index) => models.findIndex((other) => other.id === model.id) === index)
      // Strata answers to any model name, but lists none while its model is unloaded or the key is wrong. Offer
      // its model anyway, so the menu is never empty and a request shows Strata's real error instead.
      return unique.length > 0 ? unique : [FALLBACK]
    }),
  model: (item) => ({
    id: item.id,
    name: item.name,
    context: item.context,
    vision: item.vision,
    // llama.cpp-style servers don't report tool support, and Qwen models call tools, so assume yes unless told no.
    tools: item.tools ?? true,
  }),
})

export const StrataPlugin = make()
