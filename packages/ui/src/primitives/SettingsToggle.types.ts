export interface SettingsToggleProps {
  value: boolean
  onValueChange: (next: boolean) => void
  accessibilityLabel?: string
  accessibilityHint?: string
}
