import React from "react"
import { Pressable, View } from "react-native"
import {
  focusRingProps,
  makeThemedStyles,
  space,
  useTheme,
  webCursor,
  webHover,
  webTransition,
} from "../theme"
import { Icon, Text, iconMap, type IconName } from "../typography"

export const LIST_LEADING = 40
export const LIST_ROW_MIN_HEIGHT = 56
/** A row with a meta line: two lines of text plus the 12pt vertical padding. */
export const LIST_ROW_META_MIN_HEIGHT = 64
export const LIST_DIVIDER_INSET = space["4"] + LIST_LEADING + space["3"]

export type RowIconTone = "neutral" | "danger"

export interface RowIconProps {
  icon: IconName
  tone?: RowIconTone
}

/**
 * The leading glyph for settings and action rows that have no photo, avatar or category mark: a bare
 * icon in the secondary ink. No tinted tile, because a tint that is not the report category encodes nothing.
 */
export function RowIcon({ icon, tone = "neutral" }: RowIconProps) {
  const styles = useStyles()
  const t = useTheme()
  return (
    <View style={styles.leading}>
      <Icon icon={iconMap[icon]} size="md" color={tone === "danger" ? t.colors.danger : t.colors.text2} />
    </View>
  )
}

export interface ListRowProps {
  leading?: React.ReactNode
  title: string
  titleLines?: 1 | 2
  sub?: React.ReactNode
  trailing?: React.ReactNode
  footer?: React.ReactNode
  onPress?: () => void
  chevron?: boolean
  destructive?: boolean
  disabled?: boolean
  pressedHighlight?: boolean
  accessibilityLabel?: string
  accessibilityHint?: string
  /** `none` when the list around the row already holds the screen gutter. */
  inset?: "gutter" | "none"
  testID?: string
}

export function ListRow({
  leading,
  title,
  titleLines,
  sub,
  trailing,
  footer,
  onPress,
  chevron,
  destructive = false,
  disabled = false,
  pressedHighlight = true,
  accessibilityLabel,
  accessibilityHint,
  inset = "gutter",
  testID,
}: ListRowProps) {
  const styles = useStyles()
  const t = useTheme()
  const content = (
    <>
      <View style={styles.line}>
        {leading ? <View style={styles.leading}>{leading}</View> : null}
        <View style={styles.meta}>
          <Text
            variant="headline"
            color={destructive ? t.colors.danger : undefined}
            numberOfLines={titleLines ?? 2}
          >
            {title}
          </Text>
          {typeof sub === "string" ? (
            <Text variant="footnote" numberOfLines={1}>
              {sub}
            </Text>
          ) : (
            (sub ?? null)
          )}
        </View>
        {trailing ? (
          <View style={styles.trailing}>
            {typeof trailing === "string" ? (
              <Text variant="footnote" numberOfLines={1} style={styles.rowValue}>
                {trailing}
              </Text>
            ) : (
              trailing
            )}
          </View>
        ) : null}
        {chevron ? (
          <Icon icon={iconMap.ChevronRight} size="sm" color={t.colors.text3} />
        ) : null}
      </View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </>
  )

  if (!onPress) {
    return (
      <View style={[styles.row, inset === "none" ? styles.flush : null, disabled ? styles.disabled : null]} testID={testID}>
        {content}
      </View>
    )
  }

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      testID={testID}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        inset === "none" ? styles.flush : null,
        webTransition,
        webCursor(disabled),
        disabled ? styles.disabled : null,
        !disabled && pressedHighlight && webHover(state) ? styles.hovered : null,
        !disabled && pressedHighlight && state.pressed ? styles.pressed : null,
      ]}
    >
      {content}
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    justifyContent: "center",
    gap: t.space["3"],
    minHeight: LIST_ROW_MIN_HEIGHT,
    paddingVertical: t.space["3"],
    paddingHorizontal: t.space["4"],
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  flush: {
    paddingHorizontal: 0,
  },
  footer: {
    paddingLeft: LIST_LEADING + t.space["3"],
  },
  pressed: {
    backgroundColor: t.colors.fill,
  },
  hovered: {
    backgroundColor: t.colors.fill,
  },
  disabled: {
    opacity: 0.5,
  },
  leading: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  trailing: {
    flexShrink: 0,
  },
  rowValue: {
    maxWidth: 160,
  },
}))
