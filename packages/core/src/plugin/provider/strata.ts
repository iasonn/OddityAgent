import { Effect, Schema } from "effect"
import { createLocalProviderPlugin } from "./local.js"

// OpenAI-compatible local inference on the Dell. Tools are on unless the server says otherwise;
// vision is off unless the server says otherwise.
const RemoteModel = Schema.Struct({
  id: Schema.String,
  name: Schema.optional(Schema.String),
  context_length: Schema.optional(Schema.Int),
  capabilities: Schema.optional(Schema.Struct({
    vision: Schema.optional(Schema.Boolean),
    tools: Schema.optional(Schema.Boolean),
  })),
})
const Response = Schema.Struct({ data: Schema.Array(RemoteModel) })

export const make = createLocalProviderPlugin({
  id: "oddityagent.provider.strata",
  providerID: "strata",
  name: "Strata",
  // The Dell that runs Strata; a `providers.strata.settings.baseURL` in config overrides it.
  origin: "http://10.0.0.60:8080",
  discover: (client) =>
    Effect.gen(function* () {
      const response = yield* client.getJson("/v1/models", Response)
      return response.data.filter((model) => model.id.trim().length > 0)
    }),
  model: (item) => ({
    id: item.id,
    name: item.name,
    context: item.context_length,
    vision: item.capabilities?.vision,
    // llama.cpp-style servers don't report tool support, and Qwen models call tools, so assume yes unless told no.
    tools: item.capabilities?.tools ?? true,
  }),
})

export const StrataPlugin = make()
