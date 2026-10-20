/**
 * The platform-gated affordance values, loaded once per platform against a stubbed `Platform.OS`
 * (react-native itself cannot load under this package's node vitest).
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import type * as WebAffordancesModule from "../webAffordances"
import { tokens, shadowSchemes } from "@civfix/tokens"
import type { Theme } from "../themes"

type Affordances = typeof WebAffordancesModule

async function load(os: "web" | "ios"): Promise<Affordances> {
  vi.resetModules()
  vi.doMock("react-native", () => ({ Platform: { OS: os } }))
  return import("../webAffordances")
}

afterEach(() => {
  vi.doUnmock("react-native")
  vi.resetModules()
})

const theme = { scheme: "light", colors: { action: "#1A1917" } } as unknown as Theme
const dark = { scheme: "dark", colors: { action: "#F2F1EE" } } as unknown as Theme

describe("inputFocusedStyle", () => {
  it("draws the action-ink border and the ring token on web", async () => {
    const { inputFocusedStyle } = await load("web")
    expect(inputFocusedStyle(theme)).toEqual({ boxShadow: tokens.shadow.ring, borderColor: "#1A1917" })
  })

  it("takes the dark scheme's own ring in dark, never the light ink ring on a dark ground", async () => {
    const { inputFocusedStyle } = await load("web")
    expect(inputFocusedStyle(dark)).toEqual({ boxShadow: shadowSchemes.dark.ring, borderColor: "#F2F1EE" })
    expect(shadowSchemes.dark.ring).not.toBe(tokens.shadow.ring)
  })

  it("ignores the native fallback on web", async () => {
    const { inputFocusedStyle } = await load("web")
    expect(inputFocusedStyle(theme, {})).toEqual({ boxShadow: tokens.shadow.ring, borderColor: "#1A1917" })
  })

  it("draws only the action-ink border on native", async () => {
    const { inputFocusedStyle } = await load("ios")
    expect(inputFocusedStyle(theme)).toEqual({ borderColor: "#1A1917" })
  })

  it("hands back the caller's own native style when it passes one", async () => {
    const { inputFocusedStyle } = await load("ios")
    expect(inputFocusedStyle(theme, {})).toEqual({})
  })
})

describe("the flat row affordances", () => {
  it("read the ring footprint off the ring token", async () => {
    const { FOCUS_RING_FOOTPRINT, FOCUS_RING_OFFSET, FOCUS_RING_WIDTH } = await load("web")
    expect(tokens.shadow.ring.startsWith(`0 0 0 ${FOCUS_RING_FOOTPRINT}px `)).toBe(true)
    expect(FOCUS_RING_WIDTH + FOCUS_RING_OFFSET).toBe(FOCUS_RING_FOOTPRINT)
  })

  it("pull the ring inside the row by its whole footprint on web, and do nothing on native", async () => {
    const web = await load("web")
    expect(web.WEB_ROW_FOCUS_INSET).toEqual({ outlineOffset: -web.FOCUS_RING_FOOTPRINT })
    const native = await load("ios")
    expect(native.WEB_ROW_FOCUS_INSET).toEqual({})
  })

  it("take the row out of the tab order on web and out of the accessibility tree on native", async () => {
    expect((await load("web")).ROW_A11Y_PROPS).toEqual({ tabIndex: -1 })
    expect((await load("ios")).ROW_A11Y_PROPS).toEqual({ accessible: false })
  })
})
