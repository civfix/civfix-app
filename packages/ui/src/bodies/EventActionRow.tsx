import React from "react"
import { View, Pressable, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps, webCursor, webHover, webTransition, MIN_TOUCH_TARGET } from "../theme"
import { Text, Icon, iconMap, type LucideIcon } from "../typography"

export interface EventActionRowProps {
  icon: LucideIcon
  label: string
  onPress?: () => void
  disabled?: boolean
  hint?: string
  destructive?: boolean
  accessibilityLabel?: string
}

export function EventActionRow({
  icon,
  label,
  onPress,
  disabled = false,
  hint,
  destructive = false,
  accessibilityLabel,
}: EventActionRowProps) {
  const styles = useStyles()
  const t = useTheme()
  const iconColor = disabled
    ? t.colors.text3
    : destructive
      ? t.colors.danger
      : t.colors.text2

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        webTransition,
        webCursor(disabled),
        !disabled && webHover(state) ? styles.hovered : null,
        state.pressed && !disabled ? styles.pressed : null,
      ]}
    >
      <Icon icon={icon} size="sm" color={iconColor} />
      <View style={styles.meta}>
        <Text variant="headline"
          style={[
            styles.label,
            destructive ? styles.labelDestructive : null,
            disabled ? styles.labelDisabled : null,
          ]}
        >
          {label}
        </Text>
        {hint ? <Text variant="caption" style={styles.hint}>{hint}</Text> : null}
      </View>
      {!disabled ? (
        <Icon icon={iconMap.ChevronRight} size="sm" color={t.colors.text3} />
      ) : null}
    </Pressable>
  )
}

export function EventActionRows({ children }: { children: React.ReactNode }) {
  const styles = useStyles()
  const rows = React.Children.toArray(children).filter(Boolean)
  return (
    <View>
      {rows.map((row, index) => (
        <React.Fragment key={React.isValidElement(row) ? (row.key ?? index) : index}>
          {index > 0 ? <View style={styles.divider} /> : null}
          {row}
        </React.Fragment>
      ))}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["2"],
  },
  hovered: {
    backgroundColor: t.colors.fill,
  },
  pressed: {
    opacity: 0.7,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    color: t.colors.text,
  },
  labelDestructive: {
    color: t.colors.danger,
  },
  labelDisabled: {
    color: t.colors.text3,
  },
  hint: {
    color: t.colors.text3,
    marginTop: t.space.hair,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
  },
}))
