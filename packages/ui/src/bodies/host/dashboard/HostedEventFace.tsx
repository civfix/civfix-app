import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../../../theme"
import { Text } from "../../../typography"
import { DateTile } from "../../../primitives/DateBadge"

// The canonical event row's drawing (`EventRowView`: date mark, two-line title, info line, place) for a row
// that is not a CleanupDTO: a host's portfolio entry (`HostedEventDTO`), with one control beside it.
// Integration: slop-all's `EventRowFace` takes a CleanupDTO and has no press target or trailing slot; this
// file folds into it once that face exports its parts.
export interface HostedEventFaceProps {
  title: string
  /** The date mark's day and month. */
  day: string
  month: string
  /** The info line's first word: the viewer's part, or "Cancelled". */
  lead?: string | null
  leadTone?: "default" | "danger"
  /** Day and time ("Sun 9:00 AM"). */
  time: string
  /** One more fact after the time ("2 going", "12 of 20 signed up"). */
  fact?: string | null
  place?: string | null
  distance?: string | null
  onPress: () => void
  divider?: boolean
  accessibilityLabel: string
  /** At most one control beside the row's pressable (a host's ⋯), never inside it. */
  trailing?: React.ReactNode
}

export const HostedEventFace = React.memo(function HostedEventFace({
  title,
  day,
  month,
  lead,
  leadTone = "default",
  time,
  fact,
  place,
  distance,
  onPress,
  divider = true,
  accessibilityLabel,
  trailing,
}: HostedEventFaceProps) {
  const styles = useStyles()
  const th = useTheme()
  const row = (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        trailing ? styles.rowWithTrailing : null,
        !trailing && divider ? styles.divider : null,
        webTransition,
        webCursor(false),
        webHover(state) || state.pressed ? styles.active : null,
      ]}
    >
      <DateTile day={day} month={month} />
      <View style={styles.meta}>
        <Text variant="headline" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
        <Text variant="footnote" numeric color={th.colors.text2} numberOfLines={1}>
          {lead ? (
            <Text variant="footnoteStrong" color={leadTone === "danger" ? th.colors.danger : th.colors.text}>
              {lead}
            </Text>
          ) : null}
          {lead && time ? " · " : null}
          {time}
          {fact ? ` · ${fact}` : null}
        </Text>
        {place || distance ? (
          <View style={styles.placeLine}>
            {place ? (
              <Text variant="footnote" color={th.colors.text2} numberOfLines={1} style={styles.place}>
                {place}
              </Text>
            ) : null}
            {distance ? (
              <Text variant="footnote" numeric color={th.colors.text2} numberOfLines={1} style={styles.distance}>
                {place ? `\u00a0· ${distance}` : distance}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  )
  if (!trailing) return row
  return (
    <View style={[styles.withTrailing, divider ? styles.divider : null]}>
      {row}
      <View style={styles.trailing}>{trailing}</View>
    </View>
  )
})


const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 64,
    paddingVertical: t.space["3"],
  },
  rowWithTrailing: {
    flex: 1,
    minWidth: 0,
  },
  withTrailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  trailing: {
    flexShrink: 0,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  active: {
    backgroundColor: t.colors.fill,
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  title: {
    color: t.colors.text,
  },
  placeLine: {
    flexDirection: "row",
    minWidth: 0,
  },
  place: {
    flexShrink: 1,
    minWidth: 0,
  },
  distance: {
    flexShrink: 0,
  },
}))
