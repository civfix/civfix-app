import React from "react"
import { View } from "react-native"
import type { ReportCategory } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { FramedImage } from "../primitives"
import { TeardropPin } from "./pins"

export interface ReportMarkProps {
  category: ReportCategory
  thumbUrl?: string | null
  /** The square's side: 40 in list rows, 64 in the map preview. */
  size: number
}

/**
 * How a report is pictured beside its title everywhere a list or preview shows one: its photo, or, with no
 * photo, the same pin the map draws for it. One mark, so a report reads the same on the map, in a cluster
 * list and in the preview (S95).
 */
export function ReportMark({ category, thumbUrl, size }: ReportMarkProps) {
  const styles = useStyles()
  const box = { width: size, height: size }
  if (thumbUrl) {
    return (
      <FramedImage
        source={{ uri: thumbUrl }}
        style={[styles.box, box]}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    )
  }
  return (
    <View style={[styles.box, styles.pinBox, box]}>
      <TeardropPin category={category} size={Math.round(size * PIN_SHARE)} />
    </View>
  )
}

/** The pin fills a little over half the square, the glyph size it has on the map at rest. */
const PIN_SHARE = 0.56

const useStyles = makeThemedStyles((t) => ({
  box: {
    borderRadius: t.radius.sm,
  },
  // No tile behind the pin (F-W leading): the category marker stands on the row's own ground.
  pinBox: {
    alignItems: "center",
    justifyContent: "center",
  },
}))
