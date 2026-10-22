import { Platform, type ViewStyle } from "react-native"
import { tokens, categoryColor, type CategoryColorKey } from "@civfix/tokens"
import { useColorSchemeName } from "./ThemeProvider"
import { themes, type Theme } from "./themes"
import { hexWithAlpha } from "./color"

export { fontFamily } from "./fontFamily"

export {
  typeScale,
  numeric,
  noShadow,
  radius,
  space,
  motion,
  themes,
  themeFor,
} from "./themes"
export type {
  NativeShadowStyle,
  WebShadowStyle,
  ShadowStyle,
  ShadowKey,
  ThemeShadows,
  ImageFrameStyle,
  Theme,
  TypeScaleName,
} from "./themes"

export {
  APPEARANCE_PREFERENCES,
  DEFAULT_APPEARANCE_PREFERENCE,
  isAppearancePreference,
  resolveColorScheme,
} from "./schemes"
export type {
  AppearancePreference,
  ColorSchemeName,
  ColorPalette,
  ShadowTokens,
  ThemeColors,
  ThemeChrome,
  ChromeSpec,
} from "./schemes"

export {
  setAppearancePreferenceStore,
  getAppearancePreference,
  setAppearancePreference,
  useAppearancePreference,
} from "./appearance"
export type { AppearancePreferenceStore } from "./appearance"

export { ThemeProvider, useColorSchemeName } from "./ThemeProvider"
export type { ThemeProviderProps, ThemeContextValue } from "./ThemeProvider"

export { makeThemedStyles } from "./themedStyles"
export type { ThemedStyleFactory, ThemedStylesHook } from "./themedStyles"

export function useTheme(): Theme {
  return themes[useColorSchemeName()]
}

/**
 * A pin is an SVG shape, so on web it needs a `drop-shadow` filter (a box-shadow would draw its bounding
 * box). Neutral like every other elevation: a pin's colour is its category, never a glow.
 */
export function pinShadow(theme: Theme): ViewStyle {
  const opacity = theme.scheme === "dark" ? 0.6 : 0.3
  if (Platform.OS === "web") {
    return { filter: `drop-shadow(0 1px 2px ${hexWithAlpha("#000000", opacity)})` } as unknown as ViewStyle
  }
  return {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: opacity,
    shadowRadius: 2,
    elevation: 3,
  } as ViewStyle
}

export { categoryColor }
export type { CategoryColorKey }

export { EASE_STANDARD_CSS } from "./motion"
export {
  PRESSED_OPACITY,
  PRESSED_OPACITY_SUBTLE,
  HOVERED_OPACITY,
  DISABLED_OPACITY,
  DISABLED_OPACITY_FAINT,
  STATE_LAYER_HOVER,
  STATE_LAYER_PRESSED,
} from "./opacity"
export { MIN_TOUCH_TARGET, hitSlopToTarget } from "./touchTarget"
export type { TimingRecipe, EaseTuple } from "./motion"

export { wash, categoryWash } from "./color"

export const wordmarkColors: readonly string[] = [
  tokens.color.brand.bloom,
  tokens.color.sun["600"],
  tokens.color.brand.moss,
  tokens.color.brand.sky,
  tokens.color.brand.lilac,
  tokens.color.brand.bloom,
]

export const supportsBlur = Platform.OS === "ios"

export { useLayoutMode, type LayoutMode } from "./useLayoutMode"

export { useReducedMotion } from "./useReducedMotion"

export { a11yState } from "./a11yState"
export type { A11yStateProps } from "./a11yState"

export {
  webCursor,
  webCursorPointer,
  webCursorColResize,
  webSelectableText,
  webBreakAnywhere,
  webNoSelect,
  webInputReset,
  webTransition,
  webHover,
  focusRingProps,
  focusRingInsetProps,
  webScrimProps,
  headingLevel,
  stopPress,
  linkKeyProps,
  inputFocusedStyle,
  ROW_A11Y_PROPS,
  WEB_ROW_FOCUS_INSET,
  FOCUS_RING_COLOR,
  FOCUS_RING_OFFSET,
  FOCUS_RING_WIDTH,
  FOCUS_RING_OUTLINE,
} from "./webAffordances"

export const POST_SURFACE: "flat" | "card" = "flat"
