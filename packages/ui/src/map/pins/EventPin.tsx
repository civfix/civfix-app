import React from "react"
import { View } from "react-native"
import type { EventKind } from "@civfix/contract"
import { pinShadow, useTheme } from "../../theme"
import { PinSvg, PinBadge, type PinBadge as PinBadgeValue } from "./PinSvg"
import { eventPinTarget, pinAppearanceFor } from "./appearance"

export const EventPin = React.memo(function EventPin({
  size = 38,
  active = false,
  eventKind = "cleanup",
  badge = null,
}: {
  size?: number
  active?: boolean
  eventKind?: EventKind
  badge?: PinBadgeValue
}) {
  const t = useTheme()
  const w = active ? 50 : size
  const { fill, glyph } = pinAppearanceFor(eventPinTarget(eventKind), t.scheme)
  return (
    <View style={pinShadow(t)}>
      <PinSvg fill={fill} glyph={glyph} size={w} />
      <PinBadge badge={badge} />
    </View>
  )
}, (prev, next) =>
  prev.size === next.size &&
  prev.active === next.active &&
  prev.eventKind === next.eventKind &&
  prev.badge === next.badge,
)
