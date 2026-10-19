import React from "react"
import { Text as RNText, type TextProps, type TextStyle } from "react-native"
import {
  numeric,
  themes,
  useColorSchemeName,
  webSelectableText,
  type ColorSchemeName,
  type Theme,
  type TypeScaleName,
} from "../theme"

export type TextVariant = TypeScaleName

type VariantStyles = Record<TextVariant, TextStyle>

function makeVariantStyles(t: Theme): VariantStyles {
  const c = t.colors
  return {
    title1: { ...t.type.title1, color: c.text },
    title2: { ...t.type.title2, color: c.text },
    title3: { ...t.type.title3, color: c.text },
    headline: { ...t.type.headline, color: c.text },
    body: { ...t.type.body, color: c.text },
    footnote: { ...t.type.footnote, color: c.text2 },
    footnoteStrong: { ...t.type.footnoteStrong, color: c.text2 },
    caption: { ...t.type.caption, color: c.text3 },
    captionStrong: { ...t.type.captionStrong, color: c.text2 },
    mono: { ...t.type.mono, color: c.text },
  }
}

const VARIANT_STYLES: Record<ColorSchemeName, VariantStyles> = {
  light: makeVariantStyles(themes.light),
  dark: makeVariantStyles(themes.dark),
}

function withSelect(styles: VariantStyles): Record<TextVariant, [TextStyle, TextStyle]> {
  return Object.fromEntries(
    Object.entries(styles).map(([variant, style]) => [variant, [style, webSelectableText]]),
  ) as Record<TextVariant, [TextStyle, TextStyle]>
}

const VARIANT_STYLES_WITH_SELECT: Record<
  ColorSchemeName,
  Record<TextVariant, [TextStyle, TextStyle]>
> = {
  light: withSelect(VARIANT_STYLES.light),
  dark: withSelect(VARIANT_STYLES.dark),
}

export interface AppTextProps extends TextProps {
  variant?: TextVariant
  /** Wins over a `color` in `style`: the prop is the call site's explicit decision for this one element. */
  color?: string
  /** Tabular figures, for counts, times, distances and durations that sit in columns or update live. */
  numeric?: boolean
}

function TextImpl({ variant = "body", color, numeric: tabular, style, ...rest }: AppTextProps) {
  const scheme = useColorSchemeName()
  const flat =
    color || style || tabular
      ? [
          VARIANT_STYLES[scheme][variant],
          webSelectableText,
          tabular ? numeric : null,
          style,
          color ? { color } : null,
        ]
      : VARIANT_STYLES_WITH_SELECT[scheme][variant]
  return <RNText {...rest} style={flat} />
}

export const Text = React.memo(TextImpl)
