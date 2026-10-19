import React from "react"
import { View, Pressable, StyleSheet } from "react-native"
import {
  HOVERED_OPACITY,
  PRESSED_OPACITY_SUBTLE,
  focusRingProps,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webTransition,
} from "../theme"
import { ChromeSurface } from "../surface"
import { HEADER_CONTROL_SIZE } from "./headerControls"

const SIZE = HEADER_CONTROL_SIZE

export interface GlassButtonProps {
  onPress: () => void
  children: React.ReactNode
  accessibilityLabel: string
  active?: boolean
  expanded?: boolean
  dot?: boolean
}

export function GlassButton({
  onPress,
  children,
  accessibilityLabel,
  active = false,
  expanded,
  dot = false,
}: GlassButtonProps) {
  const styles = useStyles()
  const t = useTheme()
  const solidFill = active
    ? { backgroundColor: t.chrome.active.fill, borderColor: t.chrome.active.fill }
    : null

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        hitSlop={6}
        {...focusRingProps}
        style={(state) => [
          styles.base,
          webTransition,
          webCursor(),
          t.shadows.raised,
          solidFill,
          webHover(state) ? styles.hovered : null,
          state.pressed ? styles.pressed : null,
        ]}
      >
        {!solidFill ? (
          <ChromeSurface kind="button" style={[StyleSheet.absoluteFill, styles.noPointer]} />
        ) : null}

        <View style={styles.inner}>{children}</View>
      </Pressable>

      {dot ? <View style={[styles.dot, styles.noPointer]} /> : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  wrap: {
    width: SIZE,
    height: SIZE,
  },
  base: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  inner: {
    alignItems: "center",
    justifyContent: "center",
  },
  noPointer: {
    pointerEvents: "none",
  },
  hovered: {
    opacity: HOVERED_OPACITY,
  },
  pressed: {
    opacity: PRESSED_OPACITY_SUBTLE,
  },
  dot: {
    position: "absolute",
    top: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
    borderWidth: 2,
    borderColor: t.colors.surface,
  },
}))
