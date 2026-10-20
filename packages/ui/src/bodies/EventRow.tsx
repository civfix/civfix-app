import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { CleanupDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../theme"
import { Text } from "../typography"
import { DateTile } from "../primitives/DateBadge"
import { useEventWhen, useLocale, useT } from "../i18n"
import { useAuthState } from "../data"
import { pushCleanup } from "../nav/verbs"
import { eventDistanceLabel } from "./eventDistance"

export interface EventRowViewProps {
  event: CleanupDTO
  /** The viewer's or the profile owner's part in it ("Hosting", "Going", "Went"), read first on the info line. */
  role?: string | null
  /**
   * How many are going, read after the time when the row has no role. Lists where people choose an event
   * (the Events tab, search) show it; a profile's own record does not need it.
   */
  showGoing?: boolean
  /** Metres from the viewer, read after the place: the second thing a resident weighs after the time. */
  distanceMeters?: number | null
  onPress?: () => void
  divider?: boolean
  accessibilityLabel?: string
}

/** The viewer's part in an event, read first on its info line: hosting beats going. */
export function useEventRole(cleanup: CleanupDTO): string | null {
  const { t } = useT("profile-view")
  const { user } = useAuthState()
  if (user && cleanup.organizer.id === user.id) return t("events.role_hosting")
  return cleanup.joined ? t("events.role_going") : null
}

interface EventRowFaceProps {
  event: CleanupDTO
  role?: string | null
  showGoing?: boolean
  distanceMeters?: number | null
}

/** What an event row says, computed once so the row and its accessibility label cannot disagree. */
function useEventRowText({ event, role, showGoing = false, distanceMeters }: EventRowFaceProps) {
  const { locale } = useLocale()
  const { t } = useT("event-card")
  const when = useEventWhen(event)
  const { day, month } = eventChip(event.scheduledAt, locale, when.timeZone)
  const time = [when.dow, when.timeWithZone].filter(Boolean).join(" ")
  const cancelled = event.status === "cancelled"
  const lead = cancelled ? t("status_cancelled") : (role ?? null)
  const going = !lead && showGoing ? t("going", { count: event.going }) : null
  const place = event.address?.trim() || null
  const distance = eventDistanceLabel(distanceMeters ?? event.dist ?? null, locale) || null
  return { day, month, time, cancelled, lead, going, place, distance }
}

function eventRowLabel(title: string, text: ReturnType<typeof useEventRowText>): string {
  return [title, text.lead, text.time, text.going, text.place, text.distance].filter(Boolean).join(", ")
}

/**
 * The event's face without a frame or a press target: the date mark, the title, the info line and the place.
 * `EventRowView` puts it in a list row; the map's preview card puts it in its own frame (DECISIONS "One event
 * face").
 */
export function EventRowFace(props: EventRowFaceProps) {
  const text = useEventRowText(props)
  return <EventRowFaceParts title={props.event.title} text={text} />
}

function EventRowFaceParts({ title, text }: { title: string; text: ReturnType<typeof useEventRowText> }) {
  const styles = useStyles()
  const th = useTheme()
  const { day, month, time, cancelled, lead, going, place, distance } = text
  return (
    <>
      <DateTile day={day} month={month} />
      <View style={styles.meta}>
        <Text variant="headline" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
        <Text variant="footnote" numeric color={th.colors.text2} numberOfLines={1}>
          {lead ? (
            <Text variant="footnoteStrong" color={cancelled ? th.colors.danger : th.colors.text}>
              {lead}
            </Text>
          ) : null}
          {lead && time ? " · " : null}
          {time}
          {going ? ` · ${going}` : null}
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
    </>
  )
}

/**
 * The one event row, wherever events are listed (the Events tab, profiles, search, a map cluster, an
 * organization's page, a report's linked events): the date mark, a title of up to two lines, an info line
 * and the place. It reads like the report row (mark, title, info line, place) so a mixed list scans in one
 * rhythm. The info line leads with the viewer's part in the event when there is one ("Going · Sun
 * 9:00 AM"), otherwise the time and how many are going ("Tue 8:30 AM · 2 going"). It carries no RSVP
 * control: joining is a decision made on the event page, where the slots and details are.
 */
export const EventRowView = React.memo(function EventRowView({
  event,
  role,
  showGoing = false,
  distanceMeters,
  onPress,
  divider = true,
  accessibilityLabel,
}: EventRowViewProps) {
  const styles = useStyles()
  const text = useEventRowText({ event, role, showGoing, distanceMeters })
  const label = accessibilityLabel ?? eventRowLabel(event.title, text)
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
      <EventRowFaceParts title={event.title} text={text} />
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
