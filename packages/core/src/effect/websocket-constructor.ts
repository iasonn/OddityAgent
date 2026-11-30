import { Effect, Layer } from "effect"
import { Socket } from "effect/socket"
import { layer as platformLayer } from "#websocket-constructor"
import { isLocalInferenceURL } from "./local-inference-policy.js"

// OddityAgent: WebSockets may only reach loopback or private-network hosts, and never through a proxy.
const proxy = (_value: string, _environment?: Readonly<Record<string, string | undefined>>) => undefined

const layer = Layer.effect(
  Socket.WebSocketConstructor,
  Effect.gen(function* () {
    const construct = yield* Socket.WebSocketConstructor
    return (url: string, input?: Socket.WebSocketConstructorOptions) => {
      if (!isLocalInferenceURL(url)) throw new Error("OddityAgent: public WebSocket endpoint blocked")
      return construct(url, input)
    }
  }),
).pipe(Layer.provide(platformLayer))

export const WebSocketConstructor = { layer, proxy } as const
