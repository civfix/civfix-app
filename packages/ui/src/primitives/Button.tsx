import React from "react"
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"
import {
  focusRingProps,
  hitSlopToTarget,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webNoSelect,
  webTransition,
  STATE_LAYER_HOVER,
  STATE_LAYER_PRESSED,
  type Theme,
} from "../theme"
import { Icon, Text, iconMap, type LucideIcon } from "../typography"

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "destructive"
export type ButtonSize = "regular" | "compact"

export const BUTTON_HEIGHT: Readonly<Record<ButtonSize, number>> = { regular: 48, compact: 36 }
const COMPACT_HIT_SLOP = hitSlopToTarget(BUTTON_HEIGHT.compact)

export interface ButtonProps {
  label: string
  onPress: () => void
  variant?: ButtonVariant
  size?: ButtonSize
  /** Leading only: an icon after the label reads as decoration (catalog S88). */
  icon?: LucideIcon
  /** A popup button: a trailing chevron says the press opens a menu of choices, the platform convention. */
  menu?: boolean
  /** With `menu`: the list it opens is showing, so the chevron points up. */
  expanded?: boolean
  loading?: boolean
  disabled?: boolean
  /**
   * A two-state button (Follow, Going): selected renders as the primary fill so the state is visible
   * without a second colour.
   */
  selected?: boolean
  /**
   * A tertiary button at the start or end of a line of text (a section header's "See all", a lone
   * "Revoke" under a paragraph): its padding moves outside, so the label lines up with the text edge and
   * the hover and press fill still has room.
   */
  edge?: "start" | "end"
  /**
   * A tertiary step that starts something destructive ("Revoke transcript", which opens its confirm): the
   * label in `danger`, so it never reads as a heading or a neutral link. The confirm itself is `destructive`.
   */
  danger?: boolean
  /**
   * A quiet button that names a state already reached ("Following"): the label in `success`, the colour
   * the app gives a relationship or sign-up that is in place.
   */
  success?: boolean
  /**
   * `grouped` when the button sits on the grouped ground (`bgGrouped`): a disabled primary's fill is then the
   * surface, because `fill` on that ground is ~1:1 and the button reads as bare text.
   */
  ground?: "plain" | "grouped"
  accessibilityLabel?: string
  accessibilityHint?: string
  testID?: string
  style?: StyleProp<ViewStyle>
}

interface Ink {
  fill: string | undefined
  label: string
}

// An inline tertiary (`edge`) is a text link beside copy, so it takes the link colour; a free-standing
// tertiary (Cancel, Not now) stays in the text ink.
function inkFor(variant: ButtonVariant, disabled: boolean, t: Theme, grouped: boolean, inline: boolean): Ink {
  const quietFill = grouped ? t.colors.surface : t.colors.fill
  if (disabled) {
    const fill = variant === "tertiary" ? undefined : variant === "secondary" ? t.colors.surface : quietFill
    return { fill, label: t.colors.text3 }
  }
  switch (variant) {
    case "primary":
      return { fill: t.colors.action, label: t.colors.onCta }
    case "destructive":
      return { fill: t.colors.danger, label: t.colors.onDanger }
    case "secondary":
      return { fill: t.colors.surface, label: t.colors.text }
    case "tertiary":
      return { fill: undefined, label: inline ? t.colors.actionText : t.colors.text }
  }
}

/**
 * The one button. One primary per screen state; secondary for alternatives beside it; tertiary for
 * low-emphasis actions such as Cancel; destructive only as the confirm step of something irreversible.
 * Disabled is drawn with the fill and tertiary ink rather than opacity alone, and loading keeps the label
 * in place (invisible) so the button does not change width.
 */
export function Button({
  label,
  onPress,
  variant = "primary",
  size = "regular",
  icon,
  menu = false,
  expanded,
  loading = false,
  disabled = false,
  selected,
  edge,
  danger = false,
  success = false,
  ground = "plain",
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: ButtonProps) {
  const styles = useStyles()
  const t = useTheme()
  const resolved: ButtonVariant = selected === undefined ? variant : selected ? "primary" : "secondary"
  const inert = disabled || loading
  const base = inkFor(resolved, disabled, t, ground === "grouped", edge !== undefined)
  const quiet = resolved === "tertiary" || resolved === "secondary"
  const ink =
    danger && resolved === "tertiary" && !disabled
      ? { ...base, label: t.colors.danger }
      : success && quiet && !disabled
        ? { ...base, label: t.colors.success }
        : base
  const compact = size === "compact"
  return (
    <Pressable
      onPress={inert ? undefined : onPress}
      disabled={inert}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inert, busy: loading, selected, ...(menu ? { expanded: expanded === true } : null) }}
      hitSlop={compact ? COMPACT_HIT_SLOP : undefined}
      testID={testID}
      {...focusRingProps}
      style={[
        styles.base,
        compact ? styles.compact : styles.regular,
        ink.fill ? { backgroundColor: ink.fill } : null,
        resolved === "secondary" ? (disabled ? styles.outlinedDisabled : styles.outlined) : null,
        edge === "start" ? (compact ? styles.edgeStartCompact : styles.edgeStartRegular) : null,
        edge === "end" ? (compact ? styles.edgeEndCompact : styles.edgeEndRegular) : null,
        webTransition,
        webCursor(inert),
        style,
      ]}
    >
      {(state) => (
        <>
          {!inert && (state.pressed || webHover(state)) ? (
            <View
              pointerEvents="none"
              style={[
                styles.stateLayer,
                { backgroundColor: ink.label, opacity: state.pressed ? STATE_LAYER_PRESSED : STATE_LAYER_HOVER },
              ]}
            />
          ) : null}
          <View style={[styles.row, loading ? styles.hidden : null]}>
            {icon ? <Icon icon={icon} size={compact ? "sm" : "md"} color={ink.label} /> : null}
            <Text
              variant={compact ? "footnoteStrong" : "headline"}
              color={ink.label}
              numberOfLines={1}
              style={webNoSelect}
            >
              {label}
            </Text>
            {menu ? <Icon icon={expanded ? iconMap.ChevronUp : iconMap.ChevronDown} size="sm" color={ink.label} /> : null}
          </View>
          {loading ? <ActivityIndicator style={styles.spinner} color={ink.label} /> : null}
        </>
      )}
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
  },
  regular: {
    minHeight: BUTTON_HEIGHT.regular,
    paddingHorizontal: t.space["5"],
  },
  compact: {
    minHeight: BUTTON_HEIGHT.compact,
    paddingHorizontal: t.space["4"],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  // The secondary is a white pill with a strong outline: on the cream ground a fill alone sinks into it.
  outlined: {
    borderWidth: 1.5,
    borderColor: t.colors.outline,
  },
  outlinedDisabled: {
    borderWidth: 1.5,
    borderColor: t.colors.separator,
  },
  edgeStartRegular: { marginLeft: -t.space["5"] },
  edgeEndRegular: { marginRight: -t.space["5"] },
  edgeStartCompact: { marginLeft: -t.space["4"] },
  edgeEndCompact: { marginRight: -t.space["4"] },
  hidden: {
    opacity: 0,
  },
  spinner: {
    position: "absolute",
  },
  stateLayer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: t.radius.pill,
  },
}))
