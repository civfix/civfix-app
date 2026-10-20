import React from "react"
import { View, StyleSheet, type StyleProp, type ViewStyle } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, type IconName } from "../typography"
import { ToggleRowContent } from "./ToggleRowContent"
import { ListRow, RowIcon, LIST_DIVIDER_INSET, LIST_ROW_MIN_HEIGHT } from "./ListRow"
import { SectionHeader } from "./SectionHeader"

export const SETTINGS_ROW_MIN_HEIGHT = LIST_ROW_MIN_HEIGHT

export interface SettingsToggleBinding {
  value: boolean
  onValueChange: (next: boolean) => void
}

export interface SettingsRowProps {
  label: string
  icon?: IconName
  sub?: string
  /** `danger` when the sub line reports a failure on this row (a save that didn't go through). */
  subTone?: "default" | "danger"
  value?: string
  onPress?: () => void
  toggle?: SettingsToggleBinding
  variant?: "default" | "destructive"
  disabled?: boolean
  chevron?: boolean
  accessibilityLabel?: string
}

export interface SettingsSectionProps {
  label?: string
  children: React.ReactNode
  /** `text` when the rows carry no leading icon, so the divider starts where the labels do. */
  dividerInset?: "icon" | "text"
  style?: StyleProp<ViewStyle>
}

/**
 * A grouped-list section: the quiet section header, then the rows on one surface. The surface is a fill
 * step on the grouped ground (no border, no shadow), the platform settings idiom.
 */
export function SettingsSection({ label, children, dividerInset = "icon", style }: SettingsSectionProps) {
  const styles = useStyles()
  const rows = React.Children.toArray(children).filter(Boolean)
  return (
    <View style={style}>
      {label ? <SectionHeader title={label} style={styles.header} /> : null}
      <View style={styles.card}>
        {rows.map((row, index) => (
          <React.Fragment key={React.isValidElement(row) && row.key != null ? row.key : index}>
            {index > 0 ? <View style={[styles.divider, dividerInset === "text" ? styles.dividerText : null]} /> : null}
            {row}
          </React.Fragment>
        ))}
      </View>
    </View>
  )
}

export function SettingsRow({
  label,
  icon,
  sub,
  subTone = "default",
  value,
  onPress,
  toggle,
  variant = "default",
  disabled = false,
  chevron,
  accessibilityLabel,
}: SettingsRowProps) {
  const styles = useStyles()
  const th = useTheme()
  const destructive = variant === "destructive"
  const leading = icon ? <RowIcon icon={icon} tone={destructive ? "danger" : "neutral"} /> : undefined

  if (toggle) {
    return (
      <View style={styles.toggleRow}>
        <ToggleRowContent
          label={accessibilityLabel ?? label}
          hint={sub}
          value={toggle.value}
          onValueChange={toggle.onValueChange}
          columnStyle={styles.toggleTextCol}
        >
          {leading}
          <View style={styles.toggleMeta}>
            <Text variant="headline" numberOfLines={2}>
              {label}
            </Text>
            {sub ? (
              <Text
                variant="footnote"
                numberOfLines={2}
                color={subTone === "danger" ? th.colors.danger : undefined}
                accessibilityLiveRegion={subTone === "danger" ? "polite" : undefined}
              >
                {sub}
              </Text>
            ) : null}
          </View>
        </ToggleRowContent>
      </View>
    )
  }

  return (
    <ListRow
      leading={leading}
      title={label}
      sub={sub}
      trailing={value}
      onPress={onPress}
      chevron={onPress ? (chevron ?? !destructive) : false}
      destructive={destructive}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  header: {
    marginLeft: t.space["4"],
  },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.md,
    overflow: "hidden",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginLeft: LIST_DIVIDER_INSET,
  },
  dividerText: {
    marginLeft: t.space["4"],
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: SETTINGS_ROW_MIN_HEIGHT,
    paddingVertical: t.space["2"],
    paddingHorizontal: t.space["4"],
  },
  toggleTextCol: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  toggleMeta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
}))
