import React from "react"
import { View } from "react-native"
import { pinShadow, useTheme, type CategoryColorKey } from "../../theme"
import { PinSvg, PinBadge, type PinBadge as PinBadgeValue } from "./PinSvg"
import { pinAppearanceFor, reportPinTarget } from "./appearance"

export const TeardropPin = React.memo(function TeardropPin({
  category,
  size = 38,
  active = false,
  badge = null,
}: {
  category: CategoryColorKey | string
  size?: number
  active?: boolean
  badge?: PinBadgeValue
}) {
  const t = useTheme()
  const { fill, glyph } = pinAppearanceFor(reportPinTarget(category), t.scheme)
  const w = active ? 50 : size
  return (
    <View style={pinShadow(t)}>
      <PinSvg fill={fill} glyph={glyph} size={w} />
      <PinBadge badge={badge} />
    </View>
  )
}, (prev, next) =>
  prev.category === next.category &&
  prev.size === next.size &&
  prev.active === next.active &&
  prev.badge === next.badge,
)
