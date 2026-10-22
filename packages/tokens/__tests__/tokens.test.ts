import { describe, it, expect } from "vitest"
import {
  tokens,
  categoryColor,
  cleanupColor,
  color,
  colorSchemes,
  type ColorSchemeName,
} from "../src/design-tokens.js"
import { contrastRatio } from "../src/chip-contrast.js"
import { ReportCategorySchema } from "@civfix/contract"

const SCHEMES: readonly ColorSchemeName[] = ["light", "dark"]

describe("design tokens", () => {
  it("exposes the approved brand colors", () => {
    expect(tokens.color.brand.bloom).toBe("#F0685C")
    expect(tokens.color.brand.moss).toBe("#63A45A")
    expect(tokens.color.brand.sun).toBe("#D9A21B")
  })

  it("uses Hanken Grotesk for body text", () => {
    expect(tokens.font.body).toBe("Hanken Grotesk")
  })

  it("categoryColor resolves known categories", () => {
    expect(categoryColor("graffiti")).toBe("#9B7ED9")
    expect(categoryColor("trash")).toBe("#776C60")
    expect(categoryColor("water")).toBe("#74A9D8")
  })

  it("categoryColor falls back to 'other' for unknown input", () => {
    expect(categoryColor("not-a-category")).toBe(tokens.color.category.other)
  })

  it("has a color bucket for every canonical report category", () => {
    for (const cat of ReportCategorySchema.options) {
      expect(typeof categoryColor(cat)).toBe("string")
      expect(categoryColor(cat)).toMatch(/^#[0-9A-F]{6}$/i)
    }
  })

  it("cleanup color is the event gold accent", () => {
    expect(cleanupColor).toBe("#D9A21B")
    expect(color.cleanup).toBe("#D9A21B")
  })

  it("keeps danger off the brand hue so red means it destroys something", () => {
    expect(tokens.color.semantic.dangerInk).not.toBe(tokens.color.brand.bloom)
    expect(tokens.color.semantic.dangerInk).toBe(tokens.color.role.danger)
    expect(color.semantic.chartInk).toBe(tokens.color.moss["600"])
  })

  // Voyager and Dark Matter grounds (packages/ui map/mapStyle.ts): a pin must read on the basemap itself.
  const BASEMAP = { light: "#F5F3EE", dark: "#0E0E0E" } as const

  // A pin that misses 3:1 on the basemap gets the scheme's ink outline (ui map/pins/appearance.ts), so every pin
  // has to clear 3:1 against one of the two.
  it.each(SCHEMES)("puts every category and event pin at >= 3:1 on the %s basemap or its ink outline", (scheme) => {
    const { category, cleanup, brand, neutral } = colorSchemes[scheme]
    for (const hex of [...Object.values(category), cleanup, brand.lilac]) {
      const best = Math.max(contrastRatio(hex, BASEMAP[scheme]), contrastRatio(hex, neutral.ink))
      expect(best).toBeGreaterThanOrEqual(3)
    }
  })

  // The hazard pin is a step of the coral ramp (the same hex as the action in dark); the glyph tells them apart,
  // and danger stays a separate red so an error never reads as the action.
  it.each(SCHEMES)("keeps danger apart from the coral action and hazard in the %s scheme", (scheme) => {
    const { role, category, brand, bloom } = colorSchemes[scheme]
    expect(role.action).toBe(brand.bloom)
    expect(role.action).not.toBe(role.danger)
    expect([bloom["500"], bloom["600"]]).toContain(category.hazard)
    expect(role.danger).not.toBe(category.hazard)
    expect(role.danger).not.toBe(brand.bloom)
    expect(role.selected).not.toBe(role.action)
  })

  // Tertiary ink is the cream palette's quiet meta line (3.19:1 on the paper ground), so it carries the 3:1 floor
  // and never the only copy of a fact; primary, secondary and link ink clear AA.
  it.each(SCHEMES)("clears AA for the primary, secondary and link text on the ground and the fill in the %s scheme", (scheme) => {
    const { role } = colorSchemes[scheme]
    for (const ink of [role.text, role.text2]) {
      expect(contrastRatio(ink, role.bg)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(ink, role.fill)).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrastRatio(role.actionText, role.bg)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(role.actionText, role.surface)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(role.text3, role.bg)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(role.onCta, role.action)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(role.onSelected, role.selected)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(role.outline, role.bg)).toBeGreaterThan(contrastRatio(role.separator, role.bg))
  })

  it("sets type in seven integer styles at 12pt or more, at three weights", () => {
    const styles = Object.values(tokens.type)
    expect(styles).toHaveLength(7)
    for (const spec of styles) {
      expect(Number.isInteger(spec.size)).toBe(true)
      expect(Number.isInteger(spec.line)).toBe(true)
      expect(spec.size).toBeGreaterThanOrEqual(12)
      expect([400, 600, 700]).toContain(spec.weight)
    }
  })

  it.each(SCHEMES)("clears the danger contrast floors in the %s scheme", (scheme) => {
    const { semantic, neutral } = colorSchemes[scheme]
    expect(contrastRatio(semantic.dangerInk, neutral.card)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(semantic.dangerInk, neutral.paper)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(semantic.onDanger, semantic.dangerFill)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(SCHEMES)("clears the selection and success floors in the %s scheme", (scheme) => {
    const { semantic, neutral } = colorSchemes[scheme]
    expect(contrastRatio(semantic.selectedInk, semantic.selectedFill)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(semantic.successInk, neutral.card)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(SCHEMES)("keeps the chart ink at the 3:1 non-text floor in the %s scheme", (scheme) => {
    const { semantic, neutral } = colorSchemes[scheme]
    for (const surface of [neutral.card, neutral.cardTint, neutral.paper, neutral.paper2]) {
      expect(contrastRatio(semantic.chartInk, surface)).toBeGreaterThanOrEqual(3)
    }
    expect(contrastRatio(semantic.chartInk, semantic.chartTrack)).toBeGreaterThanOrEqual(3)
  })


  it("space and radius scales carry numeric values", () => {
    expect(tokens.space["4"]).toBe(16)
    expect(tokens.radius.pill).toBe(999)
    expect(tokens.radius.pin).toBe("50% 50% 50% 4px")
  })

  it("keeps the cream ground and terracotta action of the app's palette", () => {
    expect(tokens.color.role.bg).toBe("#F4EFE6")
    expect(tokens.color.role.surface).toBe("#FFFDF8")
    expect(tokens.color.role.text).toBe("#211B13")
    expect(tokens.color.role.action).toBe("#F0685C")
    expect(tokens.color.role.actionText).toBe("#B03A2C")
    expect(tokens.color.role.selected).toBe("#211B13")
  })
})
