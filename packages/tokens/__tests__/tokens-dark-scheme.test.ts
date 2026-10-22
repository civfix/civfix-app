import { describe, expect, it } from "vitest"
import {
  tokens,
  darkColor,
  darkShadow,
  colorSchemes,
  shadowSchemes,
  categoryColor,
  cleanupColorFor,
} from "../src/design-tokens.js"
import { contrastRatio, relativeLuminance } from "../src/chip-contrast.js"

function leafPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix]
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
    leafPaths(v, prefix ? `${prefix}.${k}` : k),
  )
}

describe("dark color scheme", () => {
  it("mirrors every light color key exactly", () => {
    expect(leafPaths(darkColor).sort()).toEqual(leafPaths(tokens.color).sort())
  })

  it("mirrors every light shadow key exactly", () => {
    expect(leafPaths(darkShadow).sort()).toEqual(leafPaths(tokens.shadow).sort())
  })

  it("keeps every colour a 6-digit hex, except the named translucent roles", () => {
    const TRANSLUCENT = new Set([
      "scrim",
      "scrimLightbox",
      "overlayOnMedia",
      "pressed",
      "onActionFill",
      "onActionLine",
      "onActionMuted",
      "actionWash",
    ])
    for (const path of leafPaths(darkColor)) {
      const value = path.split(".").reduce<unknown>((acc, key) => (acc as Record<string, unknown>)[key], darkColor)
      const leaf = path.split(".").pop() ?? ""
      if (path.startsWith("role.") && TRANSLUCENT.has(leaf)) expect(value).toMatch(/^rgba\(/)
      else expect(value).toMatch(/^#[0-9A-F]{6}$/)
    }
  })

  it("exposes both schemes under one lookup", () => {
    expect(colorSchemes.light).toBe(tokens.color)
    expect(colorSchemes.dark).toBe(darkColor)
    expect(shadowSchemes.light).toBe(tokens.shadow)
    expect(shadowSchemes.dark).toBe(darkShadow)
  })

  it("clears WCAG AA body-text contrast on the dark surfaces", () => {
    const { neutral } = darkColor
    for (const surface of [neutral.paper, neutral.paper2, neutral.card, neutral.cardTint]) {
      expect(contrastRatio(neutral.ink, surface)).toBeGreaterThanOrEqual(7)
      expect(contrastRatio(neutral.ink2, surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(neutral.ink3, surface)).toBeGreaterThanOrEqual(3)
    }
  })

  it("clears WCAG AA body-text contrast on the LIGHT surfaces (ink3 on paper2 is a known 2.86 exception)", () => {
    const { neutral } = tokens.color
    for (const surface of [neutral.paper, neutral.paper2, neutral.card, neutral.cardTint]) {
      expect(contrastRatio(neutral.ink, surface)).toBeGreaterThanOrEqual(7)
      expect(contrastRatio(neutral.ink2, surface)).toBeGreaterThanOrEqual(4.5)
    }
    for (const surface of [neutral.paper, neutral.card, neutral.cardTint]) {
      expect(contrastRatio(neutral.ink3, surface)).toBeGreaterThanOrEqual(3)
    }
  })

  it("keeps the light hairline border visible on the surfaces it divides", () => {
    const { neutral } = tokens.color
    expect(contrastRatio(neutral.ink5, neutral.paper)).toBeGreaterThanOrEqual(1.1)
    expect(contrastRatio(neutral.ink5, neutral.card)).toBeGreaterThanOrEqual(1.25)
  })

  it("lifts the card above the paper ground and sets the fill one step below it", () => {
    const { neutral, role } = tokens.color
    expect(role.bg).toBe(neutral.paper)
    expect(role.surface).toBe(neutral.card)
    expect(role.fill).toBe(neutral.paper2)
    expect(relativeLuminance(neutral.card)).toBeGreaterThan(relativeLuminance(neutral.paper))
    expect(relativeLuminance(neutral.paper2)).toBeLessThan(relativeLuminance(neutral.paper))
  })

  it("keeps every category pin distinguishable from the dark paper (3:1 non-text floor)", () => {
    for (const hex of Object.values(darkColor.category)) {
      expect(contrastRatio(hex, darkColor.neutral.paper)).toBeGreaterThanOrEqual(3)
    }
    expect(contrastRatio(darkColor.cleanup, darkColor.neutral.paper)).toBeGreaterThanOrEqual(3)
  })

  it("keeps the dark ground legible as a glyph or count on every dark pin fill", () => {
    for (const hex of Object.values(darkColor.category)) {
      expect(contrastRatio(darkColor.neutral.paper, hex)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("keeps the dark action and danger legible on every dark surface", () => {
    const { neutral, role } = darkColor
    for (const surface of [neutral.paper, neutral.paper2, neutral.card, neutral.cardTint]) {
      expect(contrastRatio(role.action, surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(role.danger, surface)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("keeps every category pin distinguishable from the dark card surfaces (3:1 non-text floor)", () => {
    for (const surface of [darkColor.neutral.card, darkColor.neutral.cardTint]) {
      for (const hex of Object.values(darkColor.category)) {
        expect(contrastRatio(hex, surface)).toBeGreaterThanOrEqual(3)
      }
      expect(contrastRatio(darkColor.cleanup, surface)).toBeGreaterThanOrEqual(3)
    }
  })

  it("keeps the light scheme the default for the category helpers", () => {
    expect(categoryColor("hazard")).toBe(tokens.color.category.hazard)
    expect(categoryColor("hazard", "light")).toBe(tokens.color.category.hazard)
    expect(categoryColor("hazard", "dark")).toBe(darkColor.category.hazard)
    expect(categoryColor("nope", "dark")).toBe(darkColor.category.other)
    expect(cleanupColorFor("light")).toBe(tokens.color.cleanup)
    expect(cleanupColorFor("dark")).toBe(darkColor.cleanup)
  })
})
