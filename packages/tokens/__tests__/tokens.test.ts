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
    expect(categoryColor("graffiti")).toBe("#8A5CD6")
    expect(categoryColor("trash")).toBe("#6B5E50")
    expect(categoryColor("water")).toBe("#2F7FD1")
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

  it("cleanup color is the event amber", () => {
    expect(cleanupColor).toBe("#B07800")
    expect(color.cleanup).toBe("#B07800")
  })

  it("keeps danger off the brand hue so red means it destroys something", () => {
    expect(tokens.color.semantic.dangerInk).not.toBe(tokens.color.brand.bloom)
    expect(tokens.color.semantic.dangerInk).toBe(tokens.color.role.danger)
    expect(color.semantic.chartInk).toBe(tokens.color.role.text)
  })

  // Voyager and Dark Matter grounds (packages/ui map/mapStyle.ts): a pin must read on the basemap itself.
  const BASEMAP = { light: "#F5F3EE", dark: "#0E0E0E" } as const

  it.each(SCHEMES)("puts every category and event pin at >= 3:1 on the %s basemap", (scheme) => {
    const { category, cleanup } = colorSchemes[scheme]
    for (const hex of [...Object.values(category), cleanup]) {
      expect(contrastRatio(hex, BASEMAP[scheme])).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(SCHEMES)("keeps the action, danger and hazard apart in the %s scheme", (scheme) => {
    const { role, category, brand } = colorSchemes[scheme]
    expect(role.action).not.toBe(role.danger)
    expect(role.action).not.toBe(category.hazard)
    expect(role.action).not.toBe(brand.bloom)
    expect(role.danger).not.toBe(brand.bloom)
  })

  it.each(SCHEMES)("clears AA for every text role on the ground and the fill in the %s scheme", (scheme) => {
    const { role } = colorSchemes[scheme]
    for (const ink of [role.text, role.text2, role.text3]) {
      expect(contrastRatio(ink, role.bg)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(ink, role.fill)).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrastRatio(role.onAction, role.action)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(role.outline, role.bg)).toBeGreaterThanOrEqual(3)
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
})
