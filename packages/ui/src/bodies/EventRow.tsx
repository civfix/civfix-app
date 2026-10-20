import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { CleanupDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../theme"
import { Text } from "../typography"
import { DateTile } from "../primitives/DateBadge"
import { useEventWhen, useLocale } from "../i18n"
import { pushCleanup } from "../nav/verbs"

export interface EventRowViewProps {
  event: CleanupDTO
  /** The viewer's or the profile owner's part in it ("Hosting", "Going", "Went"), read first on the info line. */
  role?: string | null
  onPress?: () => void
  divider?: boolean
  accessibilityLabel?: string
}

/**
 * The event row for lists that are not the Events tab itself (profiles, search, discovery): the date mark,
 * a title of up to two lines, an info line ("Going · Sun 9:00 AM") and the place. It reads like the report
 * row (mark, title, info line, place) so a mixed list scans in one rhythm, and it carries no RSVP control:
 * joining is a decision made on the event page, where the details are.
 */
export const EventRowView = React.memo(function EventRowView({
  event,
  role,
  onPress,
  divider = true,
  accessibilityLabel,
}: EventRowViewProps) {
  const styles = useStyles()
  const th = useTheme()
  const { locale } = useLocale()
  const when = useEventWhen(event)
  const { day, month } = eventChip(event.scheduledAt, locale, when.timeZone)
  const time = [when.dow, when.timeWithZone].filter(Boolean).join(" ")
  const place = event.address?.trim() || null
  const label = accessibilityLabel ?? [event.title, role, time, place].filter(Boolean).join(", ")
  const press = onPress ?? (() => pushCleanup(event))

  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        divider ? styles.divider : null,
        webTransition,
        webCursor(false),
        webHover(state) || state.pressed ? styles.active : null,
      ]}
    >
      <DateTile day={day} month={month} />
      <View style={styles.meta}>
        <Text variant="headline" numberOfLines={2} style={styles.title}>
          {event.title}
        </Text>
        <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
          {role ? (
            <Text variant="footnoteStrong" color={th.colors.text}>
              {role}
            </Text>
          ) : null}
          {role && time ? " · " : null}
          {time}
        </Text>
        {place ? (
          <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
            {place}
          </Text>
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
    minHeight: 64,
    paddingVertical: t.space["3"],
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
}))
