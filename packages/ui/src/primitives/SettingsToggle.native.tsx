import React from "react"
import { Switch } from "react-native"
import { useTheme } from "../theme"
import type { SettingsToggleProps } from "./SettingsToggle.types"

/** The platform switch, so it looks, moves and announces like every other switch on the phone. */
export function SettingsToggle({
  value,
  onValueChange,
  accessibilityLabel,
  accessibilityHint,
}: SettingsToggleProps) {
  const t = useTheme()
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: t.colors.outline, true: t.colors.action }}
      thumbColor={t.colors.surface}
      ios_backgroundColor={t.colors.outline}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    />
  )
}
