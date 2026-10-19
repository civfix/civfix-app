import React from "react"
import { Pressable, View, type ViewStyle } from "react-native"
import { makeThemedStyles, motion, useReducedMotion, useTheme, webCursor, focusRingProps } from "../theme"
import type { SettingsToggleProps } from "./SettingsToggle.types"
import { KNOB_OFF_X, KNOB_ON_X, SETTINGS_TOGGLE_TRACK, settingsToggleKnob } from "./SettingsToggle.styles"

const KNOB_TRANSITION = `transform ${motion.dur.d2}ms ${motion.ease.out}`

export function SettingsToggle({
  value,
  onValueChange,
  accessibilityLabel,
  accessibilityHint,
}: SettingsToggleProps) {
  const styles = useStyles()
  const t = useTheme()
  const still = useReducedMotion() !== false
  const knobStyle = {
    transform: [{ translateX: value ? KNOB_ON_X : KNOB_OFF_X }],
    transition: still ? undefined : KNOB_TRANSITION,
  } as unknown as ViewStyle

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      aria-checked={value}
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      {...focusRingProps}
      style={[styles.target, webCursor()]}
    >
      <View style={[styles.track, { backgroundColor: value ? t.colors.action : t.colors.outline }]}>
        <View style={[styles.knob, knobStyle]} />
      </View>
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  target: {
    minHeight: 44,
    justifyContent: "center",
    flexShrink: 0,
  },
  track: SETTINGS_TOGGLE_TRACK,
  knob: settingsToggleKnob(t),
}))
