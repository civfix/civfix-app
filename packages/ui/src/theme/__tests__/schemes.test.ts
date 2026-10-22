import { describe, expect, it } from "vitest"
import { tokens, darkColor } from "@civfix/tokens"
import {
  APPEARANCE_PREFERENCES,
  isAppearancePreference,
  colorSchemes,
  makeChrome,
  makeThemeColors,
  resolveColorScheme,
} from "../schemes"

function leafPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix]
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
    leafPaths(v, prefix ? `${prefix}.${k}` : k),
  )
}

describe("resolveColorScheme", () => {
  it("follows the system only for the system preference", () => {
    expect(resolveColorScheme("system", "dark")).toBe("dark")
    expect(resolveColorScheme("system", "light")).toBe("light")
    expect(resolveColorScheme("system", null)).toBe("light")
    expect(resolveColorScheme("system", undefined)).toBe("light")
    expect(resolveColorScheme("light", "dark")).toBe("light")
    expect(resolveColorScheme("dark", "light")).toBe("dark")
  })

  it("guards the persisted preference space", () => {
    for (const p of APPEARANCE_PREFERENCES) expect(isAppearancePreference(p)).toBe(true)
    expect(isAppearancePreference("auto")).toBe(false)
    expect(isAppearancePreference(null)).toBe(false)
    expect(isAppearancePreference(1)).toBe(false)
  })
})

function luminance(hex: string): number {
  const channel = (index: number): number => {
    const c = parseInt(hex.slice(index, index + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)
}

describe("theme color schemes", () => {
  const light = makeThemeColors("light")
  const dark = makeThemeColors("dark")

  it("exposes the same semantic keys in both schemes", () => {
    expect(leafPaths(dark).sort()).toEqual(leafPaths(light).sort())
  })

  it("passes the colour roles through from the token palette, unrecoloured", () => {
    for (const [name, value] of Object.entries(tokens.color.role)) {
      expect(light[name as keyof typeof light]).toBe(value)
    }
    for (const [name, value] of Object.entries(darkColor.role)) {
      expect(dark[name as keyof typeof dark]).toBe(value)
    }
    expect(dark.category.hazard).toBe(darkColor.category.hazard)
  })

  it("keeps the hue ramps out of the UI theme: chrome reads roles, the wordmark reads brand", () => {
    for (const ramp of ["bloom", "moss", "sun", "sky", "lilac", "chipInk", "semantic", "neutral"]) {
      expect(light).not.toHaveProperty(ramp)
    }
    expect(light.brand.bloom).toBe(tokens.color.brand.bloom)
  })

  it("makes the coral the action and keeps danger and selection apart from it", () => {
    for (const scheme of [light, dark]) {
      expect(scheme.action).toBe(scheme.brand.bloom)
      expect(scheme.action).not.toBe(scheme.danger)
      expect(scheme.danger).not.toBe(scheme.category.hazard)
      expect(scheme.selected).not.toBe(scheme.action)
    }
  })

  // The cream palette's tertiary ink and its green and amber status words sit between 3:1 and 4.5:1 on the paper
  // ground, so they carry the large-text floor: they are always bold or paired with a dot or glyph, never the only
  // copy of a fact. Primary, secondary, link and danger ink clear AA.
  it("clears AA for the primary, secondary, link and danger ink, and 3:1 for the quiet and status ink, in both schemes", () => {
    for (const scheme of [light, dark]) {
      for (const ink of [scheme.text, scheme.text2, scheme.actionText, scheme.danger]) {
        expect(contrast(ink, scheme.bg)).toBeGreaterThanOrEqual(4.5)
      }
      for (const ink of [scheme.text, scheme.text2]) {
        expect(contrast(ink, scheme.fill)).toBeGreaterThanOrEqual(4.5)
      }
      for (const ink of [scheme.text3, scheme.success, scheme.warning]) {
        expect(contrast(ink, scheme.bg)).toBeGreaterThanOrEqual(3)
      }
      expect(contrast(scheme.onCta, scheme.action)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(scheme.onSelected, scheme.selected)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(scheme.onDanger, scheme.danger)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("steps control outlines above the hairline separator on the ground", () => {
    for (const scheme of [light, dark]) {
      expect(contrast(scheme.outline, scheme.bg)).toBeGreaterThan(contrast(scheme.separator, scheme.bg))
    }
  })

  it("keeps the lightbox scrim darker than the modal scrim", () => {
    const alphaOf = (value: string): number => Number(/rgba\(\d+,\d+,\d+,([\d.]+)\)/.exec(value)?.[1])
    for (const scheme of [light, dark]) {
      expect(alphaOf(scheme.scrimLightbox)).toBeGreaterThan(alphaOf(scheme.scrim))
      expect(alphaOf(scheme.scrimLightbox)).toBeLessThan(1)
    }
  })

  it("draws chrome over the map opaque, with only the iOS dock keeping a near-opaque material", () => {
    const alphaOf = (value: string): number => {
      const parsed = /rgba\(\d+,\d+,\d+,([\d.]+)\)/.exec(value)
      return parsed ? Number(parsed[1]) : 1
    }
    for (const scheme of ["light", "dark"] as const) {
      const chrome = makeChrome(scheme)
      expect(leafPaths(chrome).sort()).toEqual(leafPaths(makeChrome("light")).sort())
      for (const surface of [chrome.button, chrome.sheet, chrome.popover]) {
        expect(alphaOf(surface.fill)).toBe(1)
        expect(surface.blurIntensity).toBe(0)
      }
      expect(alphaOf(chrome.dock.fill)).toBeGreaterThanOrEqual(0.94)
      expect(chrome.active).toEqual({ fill: colorSchemes[scheme].role.selected, icon: colorSchemes[scheme].role.onSelected })
    }
  })
})
