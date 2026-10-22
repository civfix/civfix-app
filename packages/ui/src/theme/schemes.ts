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

/** The web focus ring's ink (webAffordances): the action text colour, so focus and links agree. */
export const ACTION_INK: Readonly<Record<ColorSchemeName, string>> = {
  light: colorSchemes.light.role.actionText,
  dark: colorSchemes.dark.role.actionText,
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
    shadowColor: scheme === "dark" ? "#000000" : palette.neutral.ink,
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
  const dark = scheme === "dark"
  const dockAlpha = dark ? "rgba(33,28,21,0.94)" : "rgba(253,250,244,0.94)"
  return {
    button: { fill: r.surface, border: r.separator, blurIntensity: 0 },
    sheet: { fill: r.surface, border: r.separator, blurIntensity: 0, input: r.fill },
    popover: { fill: r.surface, border: r.separator, blurIntensity: 0 },
    dock: {
      fill: dockAlpha,
      fillFallback: r.surface,
      border: r.separator,
      blurIntensity: 30,
      selected: dark ? "rgba(241,234,224,0.12)" : "rgba(33,27,19,0.10)",
      shadow: { color: dark ? "rgba(0,0,0,0.45)" : "rgba(33,27,19,0.14)", offsetY: 2, radius: 8 },
    },
    grabHandle: dark ? "rgba(235,235,245,0.30)" : "rgba(60,60,67,0.26)",
    active: { fill: r.selected, icon: r.onSelected },
  }
}

export function shadowTokensFor(scheme: ColorSchemeName): ShadowTokens {
  return shadowSchemes[scheme]
}
