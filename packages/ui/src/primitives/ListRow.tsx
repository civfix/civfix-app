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
import { ToggleRowContent } from "./ToggleRowContent"

export const LIST_LEADING = 40
export const LIST_ROW_MIN_HEIGHT = 56
/** A row with a meta line: two lines of text plus the 12pt vertical padding. */
export const LIST_ROW_META_MIN_HEIGHT = 64
/** A one-line setting (label and value in body), the grouped-list density of the platform settings apps. */
export const SETTING_ROW_MIN_HEIGHT = 52
export const LIST_DIVIDER_INSET = space["4"] + LIST_LEADING + space["3"]

export type RowIconTone = "neutral" | "danger"

export interface RowIconProps {
  icon: IconName
  tone?: RowIconTone
}

/**
 * The leading glyph for action rows that have no photo, avatar or category mark: a bare icon in the
 * secondary ink. No tinted tile, because a tint that is not the report category encodes nothing.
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

export interface ListRowToggle {
  value: boolean
  onValueChange: (next: boolean) => void
}

/**
 * `item` names a thing (a person, a place, an event): the title is `headline`. `setting` names a choice on a
 * grouped settings list: the label is `body`, a value sits at the trailing edge in `body` `text2`, and a
 * helper line wraps in full, because it states a consequence the person has to read.
 */
export type ListRowVariant = "item" | "setting"

export interface ListRowProps {
  leading?: React.ReactNode
  title: string
  titleLines?: 1 | 2
  sub?: React.ReactNode
  /** `danger` when the sub line itself is the row's answer and it failed (a request whose result is the line). */
  subTone?: "default" | "danger"
  /**
   * A failure on this row (a switch whose save did not go through), in danger under the sub line, which stays: the
   * person retrying still reads what the setting does.
   */
  error?: string
  trailing?: React.ReactNode
  footer?: React.ReactNode
  onPress?: () => void
  /** Only for a row that opens another screen of the app. */
  chevron?: boolean
  /** The row leaves the app (a browser, the mail app): an outward arrow instead of the chevron. */
  external?: boolean
  /** A switch at the trailing edge; the whole row flips it and the switch is the one screen-reader stop. */
  toggle?: ListRowToggle
  variant?: ListRowVariant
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
  subTone = "default",
  error,
  trailing,
  footer,
  onPress,
  chevron,
  external = false,
  toggle,
  variant = "item",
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
  const setting = variant === "setting"
  const subDanger = subTone === "danger"
  const subNode =
    typeof sub === "string" ? (
      <Text
        variant="footnote"
        numberOfLines={setting ? undefined : 1}
        color={subDanger ? t.colors.danger : undefined}
        accessibilityLiveRegion={subDanger ? "polite" : undefined}
      >
        {sub}
      </Text>
    ) : (
      (sub ?? null)
    )
  const errorNode = error ? (
    <Text variant="footnote" color={t.colors.danger} accessibilityLiveRegion="polite">
      {error}
    </Text>
  ) : null
  const titleNode = (
    <Text
      variant={setting ? "body" : "headline"}
      color={destructive ? t.colors.danger : undefined}
      numberOfLines={titleLines ?? 2}
    >
      {title}
    </Text>
  )
  const rowStyle = [
    styles.row,
    setting ? styles.settingRow : null,
    inset === "none" ? styles.flush : null,
  ]

  if (toggle) {
    const toggleHint = typeof sub === "string" ? sub : accessibilityHint
    return (
      <View style={[rowStyle, styles.line, disabled ? styles.disabled : null]} testID={testID}>
        <ToggleRowContent
          label={accessibilityLabel ?? title}
          hint={toggleHint}
          value={toggle.value}
          onValueChange={toggle.onValueChange}
          columnStyle={styles.toggleColumn}
        >
          {leading ? <View style={styles.leading}>{leading}</View> : null}
          <View style={styles.meta}>
            {titleNode}
            {subNode}
            {errorNode}
          </View>
        </ToggleRowContent>
      </View>
    )
  }

  const content = (
    <>
      <View style={styles.line}>
        {leading ? <View style={styles.leading}>{leading}</View> : null}
        <View style={styles.meta}>
          {titleNode}
          {subNode}
          {errorNode}
        </View>
        {trailing ? (
          <View style={[styles.trailing, setting ? styles.settingTrailing : null]}>
            {typeof trailing === "string" ? (
              <Text
                variant={setting ? "body" : "footnote"}
                color={setting ? t.colors.text2 : undefined}
                numberOfLines={1}
                style={setting ? styles.settingValue : styles.rowValue}
              >
                {trailing}
              </Text>
            ) : (
              trailing
            )}
          </View>
        ) : null}
        {external ? (
          <Icon icon={iconMap.ArrowUpRight} size="sm" color={t.colors.text3} />
        ) : chevron ? (
          <Icon icon={iconMap.ChevronRight} size="sm" color={t.colors.text3} />
        ) : null}
      </View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </>
  )

  if (!onPress) {
    return (
      <View style={[rowStyle, disabled ? styles.disabled : null]} testID={testID}>
        {content}
      </View>
    )
  }

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole={external ? "link" : "button"}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      testID={testID}
      {...focusRingProps}
      style={(state) => [
        rowStyle,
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
  settingRow: {
    minHeight: SETTING_ROW_MIN_HEIGHT,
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
  toggleColumn: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  trailing: {
    flexShrink: 0,
  },
  settingTrailing: {
    flexShrink: 1,
    maxWidth: "60%",
  },
  rowValue: {
    maxWidth: 160,
  },
  settingValue: {
    textAlign: "right",
  },
}))
