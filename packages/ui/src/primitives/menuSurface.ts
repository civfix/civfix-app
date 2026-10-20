import { StyleSheet, type TextStyle, type ViewStyle } from "react-native"
import { MIN_TOUCH_TARGET, PRESSED_OPACITY_SUBTLE, type Theme } from "../theme"

export function menuSurfaceStyle(t: Theme): ViewStyle {
  return {
    paddingVertical: t.space["1"],
    paddingHorizontal: t.space["1"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    ...t.shadows.overlay,
  }
}

export interface MenuRowStyles {
  row: ViewStyle
  rowHovered: ViewStyle
  rowPressed: ViewStyle
  rowLabel: TextStyle
}

export function menuRowStyles(t: Theme, inset: number): MenuRowStyles {
  return {
    row: {
      minHeight: MIN_TOUCH_TARGET,
      flexDirection: "row",
      alignItems: "center",
      gap: inset,
      paddingHorizontal: inset,
      paddingVertical: inset,
      borderRadius: t.radius.md,
    },
    rowHovered: {
      backgroundColor: t.colors.fill,
    },
    rowPressed: {
      backgroundColor: t.colors.fill,
      opacity: PRESSED_OPACITY_SUBTLE,
    },
    rowLabel: {
      flex: 1,
    },
  }
}
