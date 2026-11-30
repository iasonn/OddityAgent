import { Button } from "@opencode/ui/button"
import { TextField } from "@opencode/ui/text-field"
import { createEffect, For, onCleanup, Show, type Component } from "solid-js"
import { createStore } from "solid-js/store"
import type { ConfigEntry } from "@opencode/client/promise"
import { useServerSDK } from "@/runtime/server/client"
import { useProviders } from "@/providers/catalog/providers"
import { formatServerError } from "@/runtime/server/errors"
import { useLanguage } from "@/runtime/i18n/language"
import { showToast } from "@/shell/notifications/toast"
import { SettingsList } from "@/settings/list"
import { SettingsRow } from "@/settings/row"
import "@/settings/settings.css"

// OddityAgent: edit the Strata server (address, API key, default model) from Settings > Providers.
// The server writes them to the global config (~/.config/oddityagent/opencode.json), reloads it, and
// rediscovers Strata's models.

const DEFAULT_URL = "http://10.0.0.60:8080/v1"

export const StrataSettings: Component = () => {
  const language = useLanguage()
  const serverSdk = useServerSDK()
  const providers = useProviders(() => undefined)
  // What Strata itself reported, through the server's model discovery.
  const discovered = () => Object.keys(providers.all().get("strata")?.models ?? {}).toSorted()
  const [store, setStore] = createStore({
    saved: undefined as { baseURL: string; hasKey: boolean; model: string } | undefined,
    baseURL: "",
    apiKey: "",
    model: "",
    saving: false,
  })

  const load = async () => {
    const saved = readSaved(await serverSdk.api.config.get(undefined))
    setStore({ saved, baseURL: saved.baseURL, model: saved.model, apiKey: "" })
  }

  createEffect(() => {
    if (serverSdk.connection.status() !== "connected") return
    void load().catch(() => undefined)
  })
  onCleanup(serverSdk.event.on("config.updated", () => void load().catch(() => undefined)))

  const addressInvalid = () => store.baseURL.trim() !== "" && !isLocalAddress(store.baseURL)
  const dirty = () =>
    !!store.saved &&
    (store.baseURL.trim() !== store.saved.baseURL || store.model.trim() !== store.saved.model || store.apiKey.trim() !== "")

  const submit = async (strata: { baseURL: string; apiKey?: string | null; model?: string | null }, title: string) => {
    setStore("saving", true)
    await serverSdk.api.experimental.config
      .update({ strata })
      .then(
        () => showToast({ title, description: language.t("settings.strata.saved.description") }),
        (error) =>
          showToast({
            variant: "error",
            title: language.t("common.requestFailed"),
            description: formatServerError(error, language.t),
          }),
      )
    setStore("saving", false)
    await load().catch(() => undefined)
  }

  const save = () =>
    submit(
      {
        baseURL: store.baseURL.trim(),
        // A blank key field keeps the saved key.
        ...(store.apiKey.trim() ? { apiKey: store.apiKey.trim() } : {}),
        model: store.model.trim() || null,
      },
      language.t("settings.strata.saved"),
    )

  const removeKey = () =>
    submit({ baseURL: store.baseURL.trim() || DEFAULT_URL, apiKey: null }, language.t("settings.strata.key.removed"))

  return (
    <div class="settings-section" data-component="strata-settings-section">
      <h3 class="settings-section-title">{language.t("settings.strata.title")}</h3>
      <SettingsList>
        <SettingsRow
          title={language.t("settings.strata.status.title")}
          description={language.t(
            !providers.ready()
              ? "settings.strata.status.checking"
              : discovered().length > 0
                ? "settings.strata.status.connected"
                : "settings.strata.status.none",
          )}
        >
          <div class="flex max-w-72 flex-wrap justify-end gap-1">
            <For each={discovered()}>
              {(id) => (
                <Button
                  size="small"
                  variant={store.model.trim() === id ? "outline" : "ghost"}
                  onClick={() => setStore("model", id)}
                >
                  {id}
                </Button>
              )}
            </For>
          </div>
        </SettingsRow>
        <SettingsRow
          title={language.t("settings.strata.address.title")}
          description={language.t("settings.strata.address.description")}
        >
          <TextField
            label={language.t("settings.strata.address.title")}
            hideLabel
            value={store.baseURL}
            onChange={(value) => setStore("baseURL", value)}
            placeholder={DEFAULT_URL}
            error={addressInvalid() ? language.t("settings.strata.address.invalid") : undefined}
            validationState={addressInvalid() ? "invalid" : "valid"}
            class="w-72"
          />
        </SettingsRow>
        <SettingsRow
          title={language.t("settings.strata.key.title")}
          description={language.t(
            store.saved?.hasKey ? "settings.strata.key.description.saved" : "settings.strata.key.description",
          )}
        >
          <div class="flex items-center gap-2">
            <TextField
              label={language.t("settings.strata.key.title")}
              hideLabel
              type="password"
              value={store.apiKey}
              onChange={(value) => setStore("apiKey", value)}
              placeholder={language.t(
                store.saved?.hasKey ? "settings.strata.key.placeholder.saved" : "settings.strata.key.placeholder",
              )}
              class="w-72"
            />
            <Show when={store.saved?.hasKey}>
              <Button variant="ghost" disabled={store.saving} onClick={() => void removeKey()}>
                {language.t("settings.strata.key.remove")}
              </Button>
            </Show>
          </div>
        </SettingsRow>
        <SettingsRow
          title={language.t("settings.strata.model.title")}
          description={language.t("settings.strata.model.description")}
        >
          <TextField
            label={language.t("settings.strata.model.title")}
            hideLabel
            value={store.model}
            onChange={(value) => setStore("model", value)}
            placeholder={language.t("settings.strata.model.placeholder")}
            class="w-72"
          />
        </SettingsRow>
      </SettingsList>
      <div class="flex justify-end">
        <Button
          disabled={!dirty() || store.saving || addressInvalid() || !store.baseURL.trim()}
          onClick={() => void save()}
        >
          {language.t(store.saving ? "settings.strata.saving" : "settings.strata.save")}
        </Button>
      </div>
    </div>
  )
}

/** The Strata settings in the global config documents (before the first project directory); the last one wins. */
function readSaved(entries: readonly ConfigEntry[]) {
  const boundary = entries.findIndex((entry) => entry.type === "directory")
  const documents = (boundary === -1 ? entries : entries.slice(0, boundary)).flatMap((entry) =>
    entry.type === "document" ? [entry.info] : [],
  )
  const settings = documents.flatMap((info) => (info.providers?.strata?.settings ? [info.providers.strata.settings] : []))
  const baseURL = settings.flatMap((item) => (typeof item.baseURL === "string" ? [item.baseURL] : [])).at(-1)
  const model = documents.flatMap((info) => (info.model ? [strataModel(info.model)] : [])).at(-1)
  return {
    baseURL: baseURL ?? DEFAULT_URL,
    hasKey: settings.some((item) => typeof item.apiKey === "string" && item.apiKey !== ""),
    model: model ?? "",
  }
}

/** The Strata model ID in a `model` setting, which the wire carries as "provider/model" or as an object. */
function strataModel(model: string | { providerID: string; model: string }) {
  if (typeof model === "string") return model.startsWith("strata/") ? model.slice("strata/".length) : ""
  return model.providerID === "strata" ? model.model : ""
}

/** Same rule as the server's local-inference policy: localhost or a literal private IPv4 address. */
function isLocalAddress(value: string) {
  if (!URL.canParse(value.trim())) return false
  const url = new URL(value.trim())
  if (url.protocol !== "http:" && url.protocol !== "https:") return false
  if (url.username || url.password) return false
  if (url.hostname === "localhost" || url.hostname === "[::1]") return true
  const octets = url.hostname.split(".")
  if (octets.length !== 4 || octets.some((part) => !/^\d+$/.test(part) || Number(part) > 255)) return false
  const [a, b] = octets.map(Number)
  return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
}
