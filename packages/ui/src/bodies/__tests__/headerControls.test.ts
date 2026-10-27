import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import {
  HEADER_AVATAR_SIZE,
  HEADER_CONTROL_RADIUS,
  HEADER_CONTROL_SIZE,
  HEADER_GLYPH_SIZE,
} from "../../primitives/headerControls"
import { GLASS_CONTROL_SIZE } from "../../map/mapControlMetrics"
import { MAP_ACTION_SIZE } from "../../shell/expandedFramePlan"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

const MIN_TOUCH_TARGET = 44

describe("one header-control token set", () => {
  it("is a single 44pt control with the lg glyph and an avatar that fills it, as on main", () => {
    expect(HEADER_CONTROL_SIZE).toBe(44)
    expect(HEADER_GLYPH_SIZE).toBe("lg")
    expect(HEADER_AVATAR_SIZE).toBe(HEADER_CONTROL_SIZE)
    expect(HEADER_CONTROL_RADIUS).toBe(HEADER_CONTROL_SIZE / 2)
    expect(HEADER_CONTROL_SIZE).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET)
  })

  it("is what every top-row control measures itself against, with no second literal", () => {
    const sources: ReadonlyArray<[string, string]> = [
      ["HeaderIconButton", read("../HeaderIconButton.tsx")],
      ["HeaderProfileButton", read("../HeaderProfileButton.tsx")],
      ["detailHeader", read("../../shell/detailHeader.ts")],
      ["MapControls", read("../../map/MapControls.tsx")],
      ["GlassButton", read("../../primitives/GlassButton.tsx")],
    ]
    for (const [name, source] of sources) {
      expect(source, `${name} does not read the header-control tokens`).toContain(
        "headerControls",
      )
    }
    expect(MAP_ACTION_SIZE).toBe(HEADER_CONTROL_SIZE)
  })

  it("gives the map's control stack the glass size the frame plan reserves", () => {
    const map = read("../../map/MapControls.tsx")
    expect(map).toContain('import { GLASS_CONTROL_SIZE } from "./mapControlMetrics"')
    expect(map).toMatch(/cell: \{[\s\S]{0,80}?width: GLASS_CONTROL_SIZE,[\s\S]{0,40}?height: GLASS_CONTROL_SIZE/)
    expect(GLASS_CONTROL_SIZE).toBe(MAP_ACTION_SIZE)
    expect(MAP_ACTION_SIZE - HEADER_CONTROL_SIZE).toBe(0)
  })
})

describe("the compact map's chrome", () => {
  const controls = read("../../map/MapControls.tsx")

  it("keeps the wordmark pill top-left and the appearance switch beside the profile", () => {
    expect(controls).toContain("<Brand size={BRAND_SIZE} />")
    expect(controls).toContain("onPress={openBrandAbout}")
    expect(controls).toMatch(/<MapThemeToggle variant="overlay" \/>\s*<HeaderProfileButton surface="overlay" \/>/)
  })

  it("stacks one layers/locate control under the profile on the right edge", () => {
    expect(controls).toContain('<HeaderProfileButton surface="overlay" />')
    expect(controls).toContain("<MapControlStack onLocate={onLocate} />")
    expect(controls).toMatch(/rightColumn: \{[\s\S]{0,80}?alignItems: "flex-end"/)
  })
})
