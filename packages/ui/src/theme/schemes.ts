import {
  colorSchemes,
  shadowSchemes,
  type ColorPalette,
  type ColorSchemeName,
  type ShadowTokens,
} from "@civfix/tokens"

export { colorSchemes }
export type { ColorSchemeName, ColorPalette, ShadowTokens }

export type AppearancePreference = "system" | ColorSchemeName

export const APPEARANCE_PREFERENCES: readonly AppearancePreference[] = ["system", "light", "dark"]

export const DEFAULT_APPEARANCE_PREFERENCE: AppearancePreference = "system"

export const COLOR_SCHEMES: readonly ColorSchemeName[] = ["light", "dark"]

export const DEFAULT_COLOR_SCHEME: ColorSchemeName = "light"

export function isAppearancePreference(value: unknown): value is AppearancePreference {
  return typeof value === "string" && (APPEARANCE_PREFERENCES as readonly string[]).includes(value)
}

function isColorSchemeName(value: unknown): value is ColorSchemeName {
  return typeof value === "string" && (COLOR_SCHEMES as readonly string[]).includes(value)
}

export function resolveSchemeName(input: unknown): ColorSchemeName {
  return isColorSchemeName(input) ? input : DEFAULT_COLOR_SCHEME
}

export function resolveColorScheme(
  preference: AppearancePreference,
  system: ColorSchemeName | null | undefined,
): ColorSchemeName {
  if (preference === "system") return resolveSchemeName(system)
  return preference
}

/** The web focus ring's ink (webAffordances): the action colour, so focus and the primary action agree. */
export const ACTION_INK: Readonly<Record<ColorSchemeName, string>> = {
  light: colorSchemes.light.role.action,
  dark: colorSchemes.dark.role.action,
}

type Roles = ColorPalette["role"]

export interface ThemeColors extends Roles {
  category: ColorPalette["category"]
  cleanup: string
  /** The wordmark's letters and the app icon only; never UI chrome. */
  brand: ColorPalette["brand"]
  shadowColor: string
  /** The camera viewfinder and media stage: black in both schemes, because the content is a photo. */
  stage: string
}

export function makeThemeColors(scheme: ColorSchemeName): ThemeColors {
  const palette = colorSchemes[scheme]
  return {
    ...palette.role,
    category: palette.category,
    cleanup: palette.cleanup,
    brand: palette.brand,
    shadowColor: "#000000",
    stage: "#000000",
  }
}

export interface ChromeSpec {
  fill: string
  border: string
  /** Non-zero only for the iOS dock, the one surface that keeps a platform material over the map. */
  blurIntensity: number
}

export interface ThemeChrome {
  button: ChromeSpec
  sheet: ChromeSpec & { input: string }
  popover: ChromeSpec
  dock: ChromeSpec & {
    fillFallback: string
    selected: string
    shadow: { color: string; offsetY: number; radius: number }
  }
  grabHandle: string
  active: { fill: string; icon: string }
}

// Every surface that carries text over map tiles is opaque, except the iOS dock, whose material sits
// at >= 0.94 alpha so labels keep AA over the busiest tiles.
export function makeChrome(scheme: ColorSchemeName): ThemeChrome {
  const r = colorSchemes[scheme].role
  const dockAlpha = scheme === "dark" ? "rgba(28,28,26,0.94)" : "rgba(255,255,255,0.94)"
  return {
    button: { fill: r.surface, border: r.separator, blurIntensity: 0 },
    sheet: { fill: r.surface, border: r.separator, blurIntensity: 0, input: r.fill },
    popover: { fill: r.surface, border: r.separator, blurIntensity: 0 },
    dock: {
      fill: dockAlpha,
      fillFallback: r.surface,
      border: r.separator,
      blurIntensity: 30,
      selected: r.fill,
      shadow: { color: "rgba(0,0,0,0.12)", offsetY: 2, radius: 8 },
    },
    grabHandle: r.outline,
    active: { fill: r.action, icon: r.onAction },
  }
}

export function shadowTokensFor(scheme: ColorSchemeName): ShadowTokens {
  return shadowSchemes[scheme]
}
