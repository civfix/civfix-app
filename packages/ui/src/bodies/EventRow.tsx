import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { CleanupDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition, type Theme } from "../theme"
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

// The viewer's part in an event (Going, Hosting) reads in the app's sign-up green, as the Going chip always has.
function leadToneColor(tone: "default" | "danger" | "success", th: Theme): string {
  if (tone === "danger") return th.colors.danger
  if (tone === "success") return th.colors.success
  return th.colors.text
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
  const { day, month, time, cancelled, lead, going, place, distance } = text
  return (
    <EventFaceLines
      title={title}
      day={day}
      month={month}
      lead={lead}
      leadTone={cancelled ? "danger" : "success"}
      time={time}
      fact={going}
      place={place}
      distance={distance}
    />
  )
}

export interface EventFaceLinesProps {
  title: string
  /** The date mark's day and month. */
  day: string
  month: string
  /** The info line's first word: the viewer's part, or "Cancelled". */
  lead?: string | null
  leadTone?: "default" | "danger" | "success"
  /** Day and time ("Sun 9:00 AM"). */
  time: string
  /** One more fact after the time ("2 going", "12 of 20 signed up"). */
  fact?: string | null
  place?: string | null
  distance?: string | null
}

/**
 * The event face's drawing from plain text, for a row whose data is not a `CleanupDTO` (a host's portfolio entry):
 * the date mark, a title of up to two lines, the info line and the place. `EventRowFace` feeds it from an event.
 */
export function EventFaceLines({ title, day, month, lead, leadTone = "default", time, fact, place, distance }: EventFaceLinesProps) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <>
      <DateTile day={day} month={month} />
      <View style={styles.meta}>
        <Text variant="headline" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
        <Text variant="footnote" numeric color={th.colors.text2} numberOfLines={1}>
          {lead ? (
            <Text variant="footnoteStrong" color={leadToneColor(leadTone, th)}>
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
    </>
  )
}

export interface EventRowFrameProps {
  onPress: () => void
  accessibilityLabel: string
  divider?: boolean
  /** At most one control beside the row's pressable (a host's ⋯ or Check in), never inside it. */
  trailing?: React.ReactNode
  children: React.ReactNode
}

/** The event row's list frame: one press target, a hairline under it, an optional control beside it. */
export function EventRowFrame({ onPress, accessibilityLabel, divider = true, trailing, children }: EventRowFrameProps) {
  const styles = useStyles()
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
      {children}
    </Pressable>
  )
  if (!trailing) return row
  return (
    <View style={[styles.withTrailing, divider ? styles.divider : null]}>
      {row}
      <View style={styles.trailing}>{trailing}</View>
    </View>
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
  const text = useEventRowText({ event, role, showGoing, distanceMeters })
  const label = accessibilityLabel ?? eventRowLabel(event.title, text)
  const press = onPress ?? (() => pushCleanup(event))

  return (
    <EventRowFrame onPress={press} accessibilityLabel={label} divider={divider}>
      <EventRowFaceParts title={event.title} text={text} />
    </EventRowFrame>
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
