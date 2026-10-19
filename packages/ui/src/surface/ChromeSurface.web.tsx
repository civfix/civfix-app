import React from "react"
import { View, type ViewStyle } from "react-native"
import { useTheme } from "../theme"
import type { ChromeSurfaceProps } from "./types"

/** Web chrome is always opaque: the browser has no system material, and text over map tiles needs AA. */
export function ChromeSurface({ kind, children, style, pointerEvents }: ChromeSurfaceProps) {
  const spec = useTheme().chrome[kind]
  const fill = "fillFallback" in spec ? spec.fillFallback : spec.fill
  const surface = {
    backgroundColor: fill,
    ...(pointerEvents ? { pointerEvents } : null),
  } as ViewStyle
  return <View style={[surface, style]}>{children}</View>
}
