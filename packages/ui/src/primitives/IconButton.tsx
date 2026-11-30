import React from "react"
import {
  Pressable,
  View,
  type AccessibilityState,
  type StyleProp,
  type View as RNView,
  type ViewStyle,
} from "react-native"
import {
  MIN_TOUCH_TARGET,
  focusRingInsetProps,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webTransition,
} from "../theme"
import { Icon, type IconSize, type LucideIcon } from "../typography"

/**
 * The drawn circle when the control floats over the map or a photo: the full 44pt box, so every floating
 * control on the map (locate, layers, appearance, profile) is one size.
 */
export const ICON_BUTTON_OVERLAY_SIZE = MIN_TOUCH_TARGET

export type IconButtonSurface = "plain" | "filled" | "overlay"

export interface IconButtonProps {
  icon: LucideIcon
  accessibilityLabel: string
  onPress: () => void
  /** For a control inside a field that collapses on blur: the press starts before the field loses focus. */
  onPressIn?: () => void
  onPressOut?: () => void
  /** `lg` in toolbars and headers, `md` in rows and cards. */
  glyph?: Extract<IconSize, "md" | "lg">
  /**
   * `plain` is a bare glyph in the text colour; `filled` sits it on the quiet fill circle (a root header's
   * action, beside the avatar); `overlay` adds an opaque surface circle, used only where the control floats
   * over the map or a photo and needs its own ground to stay legible.
   */
  surface?: IconButtonSurface
  color?: string
  disabled?: boolean
  expanded?: boolean
  accessibilityState?: AccessibilityState
  testID?: string
  style?: StyleProp<ViewStyle>
  ref?: React.Ref<RNView>
}

/** Every icon-only control: one 44pt box on every platform (react-native-web drops hitSlop). */
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  onPressIn,
  onPressOut,
  glyph = "md",
  surface = "plain",
  color,
  disabled = false,
  expanded,
  accessibilityState,
  testID,
  style,
  ref,
}: IconButtonProps) {
  const styles = useStyles()
  const t = useTheme()
  const overlay = surface === "overlay"
  const filled = surface === "filled"
  return (
    <Pressable
      ref={ref}
      onPress={disabled ? undefined : onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, expanded, ...accessibilityState }}
      aria-expanded={expanded}
      testID={testID}
      {...focusRingInsetProps}
      style={[styles.box, webCursor(disabled), style]}
    >
      {(state) => (
        <View
          style={[
            styles.face,
            webTransition,
            overlay ? [styles.overlay, t.shadows.raised] : null,
            filled ? styles.filled : null,
            !disabled && (webHover(state) || state.pressed)
              ? overlay || filled
                ? styles.overlayActive
                : styles.plainActive
              : null,
          ]}
        >
          <Icon icon={icon} size={glyph} color={disabled ? t.colors.text3 : (color ?? t.colors.text)} />
        </View>
      )}
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  box: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  face: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  plainActive: {
    backgroundColor: t.colors.fill,
  },
  overlay: {
    width: ICON_BUTTON_OVERLAY_SIZE,
    height: ICON_BUTTON_OVERLAY_SIZE,
    backgroundColor: t.colors.surface,
  },
  filled: {
    backgroundColor: t.colors.fill,
  },
  overlayActive: {
    backgroundColor: t.colors.fillPressed,
  },
}))
