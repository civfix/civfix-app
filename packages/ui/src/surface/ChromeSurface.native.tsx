import React from "react"
import { View, StyleSheet, type ViewStyle } from "react-native"
import { BlurView } from "expo-blur"
import { useTheme, supportsBlur } from "../theme"
import type { ChromeSurfaceProps } from "./types"

/**
 * Opaque everywhere except the iOS dock, which keeps the platform material behind a >= 0.94 fill so the
 * tab labels stay legible over the busiest map tiles.
 */
export function ChromeSurface({ kind, children, style, pointerEvents }: ChromeSurfaceProps) {
  const t = useTheme()
  const spec = t.chrome[kind]
  const material = supportsBlur && spec.blurIntensity > 0
  const fallback = "fillFallback" in spec ? spec.fillFallback : spec.fill
  const peStyle: ViewStyle | null = pointerEvents ? { pointerEvents } : null

  return (
    <View style={[style, peStyle]}>
      {material ? (
        <BlurView
          intensity={spec.blurIntensity}
          tint={t.scheme === "dark" ? "dark" : "light"}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        style={[StyleSheet.absoluteFill, styles.noPointer, { backgroundColor: material ? spec.fill : fallback }]}
      />
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  noPointer: {
    pointerEvents: "none",
  },
})
