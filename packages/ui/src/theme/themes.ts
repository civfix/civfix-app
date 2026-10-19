import { Platform, StyleSheet, type TextStyle, type ViewStyle } from "react-native"
import { tokens, type TypeStyleName, type TypeStyleSpec } from "@civfix/tokens"
import { fontFamily } from "./fontFamily"
import { MOTION, EASE_STANDARD as EASE_STANDARD_TOKEN } from "./motion"
import {
  COLOR_SCHEMES,
  makeChrome,
  makeThemeColors,
  shadowTokensFor,
  type ColorSchemeName,
  type ThemeChrome,
  type ThemeColors,
} from "./schemes"

const FAMILY_BY_WEIGHT: Readonly<Record<number, string>> = {
  400: fontFamily.bodyRegular,
  600: fontFamily.bodySemiBold,
  700: fontFamily.bodyBold,
}

function textStyle(spec: TypeStyleSpec, weight: number = spec.weight): TextStyle {
  const style: TextStyle = {
    fontFamily: FAMILY_BY_WEIGHT[weight] ?? fontFamily.bodyRegular,
    fontSize: spec.size,
    lineHeight: spec.line,
  }
  if (spec.tracking !== 0) style.letterSpacing = spec.tracking
  return style
}

const named = tokens.type

/**
 * The seven named text styles plus the two weight variants the spec allows (600 footnote for section
 * headers and field labels, 600 caption for count badges) and `mono` for copyable codes. Spread one into a
 * style object (`...t.type.footnote`) or pick it with `<Text variant>`; nothing else sets type.
 */
export const typeScale = {
  title1: textStyle(named.title1),
  title2: textStyle(named.title2),
  title3: textStyle(named.title3),
  headline: textStyle(named.headline),
  body: textStyle(named.body),
  footnote: textStyle(named.footnote),
  footnoteStrong: textStyle(named.footnote, 600),
  caption: textStyle(named.caption),
  captionStrong: textStyle(named.caption, 600),
  mono: { ...textStyle(named.footnote), fontFamily: fontFamily.mono },
} as const satisfies Record<TypeStyleName | "footnoteStrong" | "captionStrong" | "mono", TextStyle>

export type TypeScaleName = keyof typeof typeScale

/** Counts, times, distances and durations line up and stop jittering as they update. */
export const numeric: TextStyle = { fontVariant: ["tabular-nums"] }

export type NativeShadowStyle = {
  shadowColor: string
  shadowOffset: { width: number; height: number }
  shadowOpacity: number
  shadowRadius: number
  elevation: number
}

export type WebShadowStyle = { boxShadow: string }

export type ShadowStyle = NativeShadowStyle | WebShadowStyle

function nativeShadow(
  hex: string,
  opacity: number,
  height: number,
  radius: number,
  elevation: number,
): NativeShadowStyle {
  return {
    shadowColor: hex,
    shadowOffset: { width: 0, height },
    shadowOpacity: opacity,
    shadowRadius: radius,
    elevation,
  }
}

function shadow(cssToken: string, native: NativeShadowStyle): ShadowStyle {
  return Platform.OS === "web" ? { boxShadow: cssToken } : native
}

export type ShadowKey = "raised" | "overlay" | "pin"

export type ThemeShadows = Readonly<Record<ShadowKey, ViewStyle>>

function makeShadows(scheme: ColorSchemeName, colors: ThemeColors): ThemeShadows {
  const css = shadowTokensFor(scheme)
  const ink = colors.shadowColor
  // Dark mode separates a floating control with a hairline, because a shadow does not read on a
  // near-black ground; light mode uses the level-1 shadow alone (one separation device per surface).
  const raised: ViewStyle =
    scheme === "dark"
      ? { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.separator }
      : (shadow(css.s1, nativeShadow(ink, 0.12, 2, 6, 2)) as ViewStyle)
  return {
    raised,
    overlay: shadow(css.s3, nativeShadow(ink, scheme === "dark" ? 0.5 : 0.16, 10, 24, 8)) as ViewStyle,
    pin: shadow(css.pin, nativeShadow(ink, scheme === "dark" ? 0.5 : 0.25, 1, 3, 3)) as ViewStyle,
  }
}

export const noShadow: ViewStyle =
  Platform.OS === "web"
    ? ({ boxShadow: "none" } as ViewStyle)
    : ({ shadowOpacity: 0, elevation: 0 } as ViewStyle)

export const radius = {
  xs: tokens.radius.xs,
  sm: tokens.radius.sm,
  md: tokens.radius.md,
  lg: tokens.radius.lg,
  xl: tokens.radius.xl,
  pill: tokens.radius.pill,
} as const

export const space = tokens.space

const EASE_STANDARD = EASE_STANDARD_TOKEN

export const motion = {
  ...tokens.motion,
  ...MOTION,
  easing: EASE_STANDARD,
  slide: { duration: 280, easing: EASE_STANDARD, distance: 24 },
  fade: { duration: 200, easing: EASE_STANDARD },
  fadeUp: { duration: 250, easing: EASE_STANDARD, distance: 14, scaleFrom: 0.96 },
  slideUp: { duration: 300, easing: EASE_STANDARD, distance: 60 },
  glassIn: { duration: 250, easing: EASE_STANDARD, scaleFrom: 0.92 },
  pop: {
    duration: 200,
    from: 0.6,
    overshoot: 1,
    to: 1,
    spring: { damping: 26, stiffness: 260, mass: 0.8 },
  },
} as const

export interface ImageFrameStyle {
  borderWidth: number
  borderColor: string
}

export interface Theme {
  scheme: ColorSchemeName
  colors: ThemeColors
  chrome: ThemeChrome
  imageFrame: ImageFrameStyle
  fontFamily: typeof fontFamily
  type: typeof typeScale
  numeric: TextStyle
  space: typeof space
  radius: typeof radius
  shadows: ThemeShadows
  motion: typeof motion
}

function makeTheme(scheme: ColorSchemeName): Theme {
  const colors = makeThemeColors(scheme)
  return {
    scheme,
    colors,
    chrome: makeChrome(scheme),
    imageFrame: { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.separator },
    fontFamily,
    type: typeScale,
    numeric,
    space,
    radius,
    shadows: makeShadows(scheme, colors),
    motion,
  }
}

export const themes: Readonly<Record<ColorSchemeName, Theme>> = Object.fromEntries(
  COLOR_SCHEMES.map((scheme) => [scheme, makeTheme(scheme)]),
) as Record<ColorSchemeName, Theme>

export function themeFor(scheme: ColorSchemeName): Theme {
  return themes[scheme]
}
