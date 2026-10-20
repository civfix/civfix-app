import React from "react"
import { View } from "react-native"
import type { ReportCategory } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { FramedImage, LIST_LEADING } from "../primitives"
import { PinSvg, pinAppearanceFor, reportPinTarget } from "./pins"

/** Named sizes: `row` is a list row's leading slot, `compact` a conversation header's avatar slot. */
const NAMED_SIZE = { row: LIST_LEADING, compact: 32 } as const
/** The pin is taller than wide; these widths keep its head inside the named boxes. */
const NAMED_PIN = { row: 28, compact: 24 } as const
/** Any other box: the pin fills a little over half of it, the share it has on the map at rest. */
const PIN_SHARE = 0.56

export interface ReportMarkProps {
  category: ReportCategory
  thumbUrl?: string | null
  /** `row` (40, the default) in lists, `compact` (32) in a conversation header, or a side in points (the map preview's 64). */
  size?: keyof typeof NAMED_SIZE | number
}

/**
 * How a report is pictured beside its title everywhere it is listed or previewed: its own photo, or, with no
 * photo, the same pin and glyph the map draws for it, so a reader matches a row to a pin without a legend
 * (S95). No tile behind the pin (F-W leading): the marker stands on the row's own ground.
 */
export function ReportMark({ category, thumbUrl, size = "row" }: ReportMarkProps) {
  const styles = useStyles()
  const th = useTheme()
  const side = typeof size === "number" ? size : NAMED_SIZE[size]
  const pinSize = typeof size === "number" ? Math.round(size * PIN_SHARE) : NAMED_PIN[size]
  const box = { width: side, height: side }
  if (thumbUrl) {
    return (
      <FramedImage
        source={{ uri: thumbUrl }}
        style={[styles.box, styles.thumb, box]}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    )
  }
  const { fill, glyph } = pinAppearanceFor(reportPinTarget(category), th.scheme)
  return (
    <View style={[styles.box, styles.pinBox, box]}>
      <PinSvg fill={fill} glyph={glyph} size={pinSize} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  box: {
    borderRadius: t.radius.sm,
    flexShrink: 0,
  },
  thumb: {
    backgroundColor: t.colors.fill,
  },
  pinBox: {
    alignItems: "center",
    justifyContent: "center",
  },
}))
