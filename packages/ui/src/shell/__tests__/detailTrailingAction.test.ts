import { readFileSync } from "node:fs"
import { beforeEach, describe, expect, it } from "vitest"
import { detailTrailingActionFor } from "../detailTrailingAction"
import { ALL_DETAIL_KINDS, useNavStore } from "../../nav"
import type { DetailKind } from "../../nav"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

const BUTTON = read("../DetailTrailingButton.tsx")
const BAR = read("../DetailBar.tsx")
const SHEET = read("../SheetHeader.shared.tsx")
const PANEL = read("../ExpandedShell.tsx")
const PAGE_NATIVE = read("../PageStack.native.tsx")
const PAGE_WEB = read("../PageStack.web.tsx")
const HEADER_ICON_BUTTON = read("../../bodies/HeaderIconButton.tsx")
const CONTROLS = read("../../primitives/headerControls.ts")

const MIN_TOUCH_TARGET = 44

const num = (source: string, name: string): number => {
  const found = new RegExp(`const ${name} = ([0-9.]+)`).exec(source)
  expect(found, `${name} is gone - re-scope the guard, do not delete it`).not.toBeNull()
  return Number.parseFloat(found![1] as string)
}

function resetCompact(): void {
  useNavStore.setState({
    view: "home",
    stack: [],
    active: null,
    snap: 2,
    query: "",
    mode: "compact",
    originView: null,
  })
}

beforeEach(resetCompact)

describe("detailTrailingActionFor", () => {
  it("gives the OWN profile a settings gear, and names it from the nav namespace", () => {
    expect(detailTrailingActionFor({ kind: "profile" })).toEqual({
      icon: "Settings",
      a11yKey: "a11y.settings",
      push: { kind: "settings" },
    })
  })

  it("gives Notifications a gear to its own settings, on every layout", () => {
    expect(detailTrailingActionFor({ kind: "activity" })).toEqual({
      icon: "Settings",
      a11yKey: "a11y.notification_settings",
      push: { kind: "notification-prefs" },
    })
  })

  it("gives a signed-out visitor no Notifications gear: it would only open another sign-in wall", () => {
    expect(detailTrailingActionFor({ kind: "activity" }, false)).toBeNull()
    expect(detailTrailingActionFor({ kind: "profile" }, false)).not.toBeNull()
  })

  it("gives every OTHER kind nothing - a person's page included", () => {
    expect(detailTrailingActionFor({ kind: "person", id: "u1" })).toBeNull()
    const withAction = ALL_DETAIL_KINDS.filter(
      (kind: DetailKind) => detailTrailingActionFor({ kind }) !== null,
    )
    expect([...withAction].sort()).toEqual(["activity", "profile"])
  })

  it("gives a bare view entry and an absent entry nothing", () => {
    expect(detailTrailingActionFor(null)).toBeNull()
    expect(detailTrailingActionFor({ kind: "view", view: "map" })).toBeNull()
  })

  it("pushes the settings hub ONTO the profile, so Back returns to it", () => {
    useNavStore.getState().push({ kind: "profile" })
    const action = detailTrailingActionFor(useNavStore.getState().active)
    expect(action).not.toBeNull()
    useNavStore.getState().push(action!.push)
    expect(useNavStore.getState().active?.kind).toBe("settings")
    useNavStore.getState().back()
    expect(useNavStore.getState().active?.kind).toBe("profile")
  })
})

describe("the trailing chip", () => {
  it("performs the action's intent as a push, and nothing else", () => {
    expect(BUTTON).toContain("onPress={() => push(action.push)}")
    expect(BUTTON).toContain('accessibilityLabel={t(action.a11yKey)}')
    expect(BUTTON).toContain('useT("nav")')
    expect(BUTTON).toContain("if (!action) return null")
  })

  it("is the shared IconButton at the header glyph size, like every other top-row control", () => {
    expect(num(CONTROLS, "HEADER_CONTROL_SIZE")).toBe(44)
    expect(CONTROLS).toContain('export const HEADER_GLYPH_SIZE = "lg" satisfies IconSize')
    for (const src of [BUTTON, HEADER_ICON_BUTTON]) {
      expect(src).toContain("<IconButton")
      expect(src).toContain("glyph={HEADER_GLYPH_SIZE}")
    }
  })

  it("clears the 44pt touch minimum in the BOX, so web gets it too", () => {
    expect(num(CONTROLS, "HEADER_CONTROL_SIZE")).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET)
    expect(BUTTON).not.toContain("hitSlop")
    expect(read("../../primitives/IconButton.tsx")).toMatch(/box: \{\s*width: MIN_TOUCH_TARGET,\s*height: MIN_TOUCH_TARGET,/)
  })

  it("shows the keyboard focus ring like every other header chip", () => {
    expect(read("../../primitives/IconButton.tsx")).toContain("{...focusRingInsetProps}")
  })
})

describe("every host that draws a detail header draws the trailing chip", () => {
  const CHIP = "trailing={trailingAction ? <DetailTrailingButton action={trailingAction} /> : null}"

  it("hands it to the shared toolbar's trailing slot, which sits after the flex:1 title", () => {
    for (const [name, src] of [
      ["DetailBar", BAR],
      ["ExpandedShell's PanelHeader", PANEL],
    ] as const) {
      expect(src, `${name} must draw the trailing chip`).toContain(CHIP)
      expect(src).toContain("<ScreenHeader")
    }
    const toolbar = read("../ScreenHeader.tsx")
    expect(toolbar.indexOf("{title}")).toBeLessThan(toolbar.indexOf("{trailing}"))
    expect(toolbar).toMatch(/title: \{\s*flex: 1,/)
  })

  it("resolves the action once per host, from the entry the header describes", () => {
    expect(SHEET).toContain("trailingAction={detailTrailingActionFor(active, isAuthenticated)}")
    expect(PANEL).toContain("trailingAction={detailTrailingActionFor(held.active, isAuthenticated)}")
  })

  it("reaches both page stacks through the SHARED DetailHeader, so neither can miss it", () => {
    expect(PAGE_NATIVE).toContain("<DetailHeader active={entry} stack={stack} dismissGesture={false} />")
    expect(PAGE_WEB).toContain("<DetailHeader active={entry} stack={stack} dismissGesture={false} />")
    expect(PAGE_NATIVE).not.toContain("<DetailBar")
    expect(PAGE_WEB).not.toContain("<DetailBar")
  })
})

describe("the gear's a11y label", () => {
  const locale = (lng: string): Record<string, Record<string, string>> =>
    JSON.parse(read(`../../i18n/locales/${lng}/nav.json`)) as Record<string, Record<string, string>>

  it.each(["en", "es", "de", "ko"])("%s names it in the nav namespace", (lng) => {
    expect(locale(lng).a11y?.settings, `${lng}/nav.json is missing a11y.settings`).toBeTruthy()
  })

  it("left no orphan behind in the profile-view namespace", () => {
    for (const lng of ["en", "es", "de", "ko"]) {
      const view = JSON.parse(read(`../../i18n/locales/${lng}/profile-view.json`)) as {
        hero?: Record<string, string>
      }
      expect(view.hero?.settings_a11y).toBeUndefined()
    }
  })
})
