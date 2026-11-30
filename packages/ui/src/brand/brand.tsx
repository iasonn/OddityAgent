import { createUniqueId, For, Show, type ComponentProps } from "solid-js"

// OddityAgent branding. Every on-screen OpenCode wordmark in this fork renders from here, so the
// upstream logo files stay untouched and merge cleanly. The letters use OpenCode's pixel grid:
// 6-unit cells, 24-unit letters on a 30-unit pitch, x-height 6-36, ascender from 0, descender to 42.
// Regenerate the paths with script/brand-glyphs.py if the letters change.

export const BRAND_NAME = "OddityAgent"

export const BRAND_WIDTH = 324

export const BRAND_HEIGHT = 42

/** "oddity" in the base tone, "agent" in the strong tone; `weak` is each counter's shadow. */
export const BRAND_LETTERS = [
  { cx: 12, weak: "M18 18V30H6V18H18Z", stem: "M0 6H24V36H0V6ZM6 30H18V12H6V30Z", strong: false },
  { cx: 42, weak: "M48 18V30H36V18H48Z", stem: "M30 6H48V0H54V36H30V6ZM36 30H48V12H36V30Z", strong: false },
  { cx: 72, weak: "M78 18V30H66V18H78Z", stem: "M60 6H78V0H84V36H60V6ZM66 30H78V12H66V30Z", strong: false },
  { cx: 102, weak: "", stem: "M108 30H114V36H90V30H102V18H96V12H108V30ZM102 0H108V6H102V0Z", strong: false },
  { cx: 132, weak: "", stem: "M120 6H126V0H132V6H138V12H132V30H144V36H126V12H120V6Z", strong: false },
  { cx: 162, weak: "M168 18V30H156V18H168Z", stem: "M150 6H156V30H168V6H174V42H168V36H150V6Z", strong: false },
  { cx: 192, weak: "M198 24V30H186V24H198Z", stem: "M180 6H204V36H180V18H198V12H180V6ZM186 24V30H198V24H186Z", strong: true },
  { cx: 222, weak: "M228 18V24H216V18H228Z", stem: "M210 6H234V42H210V36H228V30H210V6ZM228 24V12H216V24H228Z", strong: true },
  { cx: 252, weak: "M264 24V30H246V24H264Z", stem: "M240 6H264V24H246V30H264V36H240V6ZM258 12H246V18H258V12Z", strong: true },
  { cx: 282, weak: "M288 36H276V18H288V36Z", stem: "M270 6H288V12H276V36H270V6ZM288 12H294V36H288V12Z", strong: true },
  { cx: 312, weak: "", stem: "M300 6H306V0H312V6H318V12H312V30H324V36H306V12H300V6Z", strong: true },
] as const

/** Flat wordmark, the replacement for `Logo` from `@opencode/ui/logo`. */
export const BrandLogo = (props: { class?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox={`0 0 ${BRAND_WIDTH} ${BRAND_HEIGHT}`}
    fill="none"
    role="img"
    aria-label={BRAND_NAME}
    classList={{ [props.class ?? ""]: !!props.class }}
  >
    <For each={BRAND_LETTERS}>
      {(letter) => (
        <>
          <Show when={letter.weak}>
            <path d={letter.weak} fill="var(--icon-weak-base)" />
          </Show>
          <path d={letter.stem} fill={letter.strong ? "var(--icon-strong-base)" : "var(--icon-base)"} />
        </>
      )}
    </For>
  </svg>
)

/** Large faded wordmark, the replacement for `Wordmark` from `@opencode/ui/wordmark`, with the same props. */
export function BrandWordmark(
  props: Pick<ComponentProps<"svg">, "class"> & { fade?: boolean; muted?: boolean; outline?: boolean },
) {
  const mask = createUniqueId()
  const maskGradient = createUniqueId()

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${BRAND_WIDTH} ${BRAND_HEIGHT}`}
      fill="none"
      role="img"
      aria-label={BRAND_NAME}
      classList={{
        [props.class ?? ""]: !!props.class,
        "overflow-visible [&_path]:[vector-effect:non-scaling-stroke]": props.outline,
      }}
    >
      <g opacity={props.muted === false ? 1 : 0.6} class="[[data-color-scheme=dark]_&]:opacity-100">
        <g mask={props.fade === false ? undefined : `url(#${mask})`}>
          <g
            opacity={props.muted === false ? 1 : 0.16 * 0.7}
            fill={props.outline ? "none" : "currentColor"}
            stroke={props.outline ? "currentColor" : undefined}
            stroke-width={props.outline ? 1 : undefined}
          >
            <For each={BRAND_LETTERS}>{(letter) => <path pathLength={props.outline ? 1 : undefined} d={letter.stem} />}</For>
          </g>
        </g>
      </g>
      <defs>
        <mask
          id={mask}
          style="mask-type:alpha"
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={BRAND_WIDTH}
          height={BRAND_HEIGHT}
        >
          <rect width={BRAND_WIDTH} height={BRAND_HEIGHT} fill={`url(#${maskGradient})`} />
        </mask>
        <linearGradient id={maskGradient} x1={BRAND_WIDTH / 2} y1="22" x2={BRAND_WIDTH / 2} y2="42" gradientUnits="userSpaceOnUse">
          <stop stop-color="white" stop-opacity="0.7" />
          <stop offset="1" stop-color="white" stop-opacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}
