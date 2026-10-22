import React from "react"
import { View, Pressable, ActivityIndicator } from "react-native"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { SETTING_ROW_MIN_HEIGHT } from "./ListRow"
import type { SelectionTone } from "./CheckboxBox"

const TRAILING_SLOT = 24

export interface RadioOptionRowProps {
  label: string
  sub?: string
  selected: boolean
  pending: boolean
  onPress: () => void
  leading?: React.ReactNode
  /** A choice that exists but cannot be taken now (a full ticket type): shown, in secondary ink, not pressable. */
  disabled?: boolean
  /** `none` when the list already sits in a page gutter (a create form, a sheet), so the text lines up with its header. */
  inset?: "gutter" | "none"
  /** `messaging` for who-can-see-it choices of a chat, which wear messaging's green check. */
  tone?: SelectionTone
}

/**
 * One choice of a single-choice list inside a SettingsSection (language, appearance, the organization on
 * your profile): the setting row's geometry, the choice marked by a coral check at the trailing edge. The
 * label keeps its weight when chosen, because the check already says it and a second signal reads as a
 * heading.
 */
export const RadioOptionRow = React.memo(function RadioOptionRow({
  label,
  sub,
  selected,
  pending,
  onPress,
  leading,
  disabled = false,
  inset = "gutter",
  tone = "action",
}: RadioOptionRowProps) {
  const styles = useStyles()
  const th = useTheme()
  const mark = tone === "messaging" ? th.colors.messaging : th.colors.action
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, busy: pending, disabled }}
      aria-checked={selected}
      aria-busy={pending}
      accessibilityLabel={label}
      accessibilityHint={sub}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        inset === "none" ? styles.rowFlush : null,
        webTransition,
        webCursor(disabled),
        !disabled && webHover(state) ? styles.rowPressed : null,
        !disabled && state.pressed ? styles.rowPressed : null,
      ]}
    >
      {leading}
      <View style={styles.rowText}>
        <Text variant="body" color={disabled ? th.colors.text2 : th.colors.text}>
          {label}
        </Text>
        {sub ? <Text variant="footnote">{sub}</Text> : null}
      </View>
      <View style={styles.trailing}>
        {pending ? (
          <ActivityIndicator size="small" color={mark} />
        ) : selected ? (
          <Icon icon={iconMap.Check} size="md" color={mark} />
        ) : null}
      </View>
    </Pressable>
  )
})

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: SETTING_ROW_MIN_HEIGHT,
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["3"],
  },
  rowFlush: {
    paddingHorizontal: 0,
  },
  rowPressed: {
    backgroundColor: t.colors.fill,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  trailing: {
    width: TRAILING_SLOT,
    height: TRAILING_SLOT,
    alignItems: "flex-end",
    justifyContent: "center",
  },
}))
