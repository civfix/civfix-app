import React from "react"
import { Pressable, View } from "react-native"
import type { CleanupDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { eventEndsAtMs } from "@civfix/contract/host"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webTransition, type Theme } from "../theme"
import { Icon, iconMap, Text } from "../typography"
import { OrgAffiliationBadge, RsvpPill } from "../primitives"
import { DateTile } from "../primitives/DateBadge"
import { useEventWhen, useLocale, useT } from "../i18n"
import { useAuthState, useJoinCleanup, useNow } from "../data"
import { pushCleanup } from "../nav/verbs"
import { eventDistanceLabel } from "./eventDistance"
import { hasEventEnded } from "./eventLifecycle"
import { useListCardStyles } from "./listCard"
import { useRowHover } from "./rowHover"

/** Room the foot line keeps free for the RSVP pill that sits in the card's corner. */
const ACTION_RESERVE = 104

export interface EventRowViewProps {
  event: CleanupDTO
  /** The viewer's or the profile owner's part in it ("Hosting", "Went"), read first on the info line. */
  role?: string | null
  /** Metres from the viewer, read after the going count. */
  distanceMeters?: number | null
  /**
   * The RSVP pill in the card's corner, as main draws it wherever events are chosen. Off where the list is a
   * record (past events on a profile) or the viewer hosts the event.
   */
  rsvp?: boolean
  onPress?: () => void
  /** Another card follows: keep the gap under this one. */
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

/** Whether the viewer organizes the event: a host is not offered an RSVP to their own event. */
function useViewerHosts(cleanup: CleanupDTO): boolean {
  const { user } = useAuthState()
  return !!user && cleanup.organizer.id === user.id
}

interface EventRowFaceProps {
  event: CleanupDTO
  role?: string | null
  distanceMeters?: number | null
  /** The map preview has no room for the blurb; every list card shows it. */
  showDescription?: boolean
}

/** What an event card says, computed once so the card and its accessibility label cannot disagree. */
function useEventRowText({ event, role, distanceMeters }: EventRowFaceProps) {
  const { locale } = useLocale()
  const { t } = useT("event-card")
  const when = useEventWhen(event)
  const { day, month } = eventChip(event.scheduledAt, locale, when.timeZone)
  const time = [when.dow, when.timeWithZone].filter(Boolean).join(" ")
  const cancelled = event.status === "cancelled"
  const lead = cancelled ? t("status_cancelled") : (role ?? null)
  const going = t("going", { count: event.going })
  const place = event.address?.trim() || null
  const distance = eventDistanceLabel(distanceMeters ?? event.dist ?? null, locale) || null
  const description = event.description?.trim() || null
  return { day, month, time, cancelled, lead, going, place, distance, description }
}

function eventRowLabel(title: string, text: ReturnType<typeof useEventRowText>): string {
  return [title, text.lead, text.time, text.place, text.going, text.distance].filter(Boolean).join(", ")
}

// The viewer's part in an event (Going, Hosting) reads in the app's sign-up green, as the Going pill does.
function leadToneColor(tone: "default" | "danger" | "success", th: Theme): string {
  if (tone === "danger") return th.colors.danger
  if (tone === "success") return th.colors.success
  return th.colors.text
}

/**
 * The event's face without a frame or a press target. `EventRowView` puts it in the list card; the map's
 * preview card puts it in its own frame (DECISIONS "One event face").
 */
export function EventRowFace({ showDescription = false, ...props }: EventRowFaceProps) {
  const text = useEventRowText(props)
  return (
    <EventFaceLines
      title={props.event.title}
      organization={props.event.organization ?? null}
      day={text.day}
      month={text.month}
      lead={text.lead}
      leadTone={text.cancelled ? "danger" : "success"}
      time={text.time}
      place={text.place}
      description={showDescription ? text.description : null}
      fact={text.going}
      distance={text.distance}
    />
  )
}

export interface EventFaceLinesProps {
  title: string
  organization?: CleanupDTO["organization"] | null
  /** The date mark's day and month. */
  day: string
  month: string
  /** The info line's first word: the viewer's part, or "Cancelled". */
  lead?: string | null
  leadTone?: "default" | "danger" | "success"
  /** Day and time ("Sun 9:00 AM"). */
  time: string
  place?: string | null
  /** Two lines of what the event is, where the list helps people choose one. */
  description?: string | null
  /** The foot line's count ("4 going", "12 of 20 signed up"). */
  fact?: string | null
  distance?: string | null
  /** The foot line leaves room for a control placed in the card's corner. */
  reserveAction?: boolean
}

/**
 * The event card's face from plain text, for a card whose data is not a `CleanupDTO` (a host's portfolio
 * entry): main's anatomy of a date tile beside the title, the info line (time and place), the blurb and a
 * foot line with how many are going. `EventRowFace` feeds it from an event.
 */
export function EventFaceLines({
  title,
  organization,
  day,
  month,
  lead,
  leadTone = "default",
  time,
  place,
  description,
  fact,
  distance,
  reserveAction = false,
}: EventFaceLinesProps) {
  const styles = useStyles()
  const th = useTheme()
  const info = [time, place].filter(Boolean).join(" · ")
  const foot = fact || distance
  return (
    <>
      <DateTile day={day} month={month} />
      <View style={styles.meta}>
        <View style={styles.titleRow}>
          <Text variant="headline" numberOfLines={2} style={styles.title}>
            {title}
          </Text>
          {organization ? <OrgAffiliationBadge organization={organization} size="sm" interactive={false} /> : null}
        </View>
        <Text variant="footnote" numeric color={th.colors.text2} numberOfLines={1}>
          {lead ? (
            <Text variant="footnoteStrong" color={leadToneColor(leadTone, th)}>
              {lead}
            </Text>
          ) : null}
          {lead && info ? " · " : null}
          {info}
        </Text>
        {description ? (
          <Text variant="footnote" color={th.colors.text2} numberOfLines={2} style={styles.description}>
            {description}
          </Text>
        ) : null}
        {foot ? (
          <View style={[styles.foot, reserveAction ? styles.footReserve : null]}>
            {fact ? <Icon icon={iconMap.Users} size="sm" color={th.colors.text3} /> : null}
            <Text variant="footnoteStrong" numeric color={th.colors.text2} numberOfLines={1} style={styles.footText}>
              {[fact, distance].filter(Boolean).join(" · ")}
            </Text>
          </View>
        ) : reserveAction ? (
          <View style={[styles.foot, styles.footReserve]} />
        ) : null}
      </View>
    </>
  )
}

export interface EventRowFrameProps {
  onPress: () => void
  accessibilityLabel: string
  divider?: boolean
  /** At most one control beside the card's pressable (a host's ⋯ or Check in), never inside it. */
  trailing?: React.ReactNode
  /** `corner` puts the control in the foot line's corner (the RSVP pill); `side` centres it on the right. */
  trailingPlacement?: "side" | "corner"
  children: React.ReactNode
}

/** The event's list card: one press target, an optional control beside it, the gap to the next card. */
export function EventRowFrame({
  onPress,
  accessibilityLabel,
  divider = true,
  trailing,
  trailingPlacement = "side",
  children,
}: EventRowFrameProps) {
  const styles = useStyles()
  const card = useListCardStyles()
  const { hovered, hoverProps } = useRowHover()
  return (
    <View
      {...hoverProps}
      style={[card.card, styles.frame, webTransition, hovered ? card.active : null, divider ? card.gap : null]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        {...focusRingProps}
        style={(state) => [styles.tap, webCursor(false), state.pressed ? styles.pressed : null]}
      >
        {children}
      </Pressable>
      {trailing ? (
        <View style={trailingPlacement === "corner" ? styles.corner : styles.side}>{trailing}</View>
      ) : null}
    </View>
  )
}

function EventRsvp({ event }: { event: CleanupDTO }) {
  const join = useJoinCleanup(event.id)
  const now = useNow(0, { boundaryAt: eventEndsAtMs(event) })
  return (
    <RsvpPill
      going={event.joined}
      onToggle={(currentlyGoing) => join.mutate(currentlyGoing)}
      busy={join.isPending}
      ended={hasEventEnded(event, now)}
      nextPath={`/cleanups/${event.id}`}
      size="sm"
    />
  )
}

/**
 * The one event card, wherever events are listed (the Events tab, profiles, search, a map cluster, an
 * organization's page, a report's linked events, a host's list): main's white card with the date tile, the
 * title, the time and place, two lines of what it is, how many are going, and the RSVP pill in its corner.
 * The info line leads with the viewer's part when there is one ("Hosting · Sun 9:00 AM").
 */
export const EventRowView = React.memo(function EventRowView({
  event,
  role,
  distanceMeters,
  rsvp = true,
  onPress,
  divider = true,
  accessibilityLabel,
}: EventRowViewProps) {
  const { t } = useT("profile-view")
  const hosts = useViewerHosts(event)
  const showRsvp = rsvp && !hosts && event.status !== "cancelled"
  // The Going pill already says the viewer is going; the word would repeat it on the line beside it.
  const lead = showRsvp && event.joined && role === t("events.role_going") ? null : role
  const text = useEventRowText({ event, role: lead, distanceMeters })
  const label = accessibilityLabel ?? eventRowLabel(event.title, text)
  const press = onPress ?? (() => pushCleanup(event))

  return (
    <EventRowFrame
      onPress={press}
      accessibilityLabel={label}
      divider={divider}
      trailing={showRsvp ? <EventRsvp event={event} /> : undefined}
      trailingPlacement="corner"
    >
      <EventFaceLines
        title={event.title}
        organization={event.organization ?? null}
        day={text.day}
        month={text.month}
        lead={text.lead}
        leadTone={text.cancelled ? "danger" : "success"}
        time={text.time}
        place={text.place}
        description={text.description}
        fact={text.going}
        distance={text.distance}
        reserveAction={showRsvp}
      />
    </EventRowFrame>
  )
})

const PILL_VISUAL = 36

const useStyles = makeThemedStyles((t) => ({
  frame: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  tap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
    borderRadius: t.radius.md,
  },
  pressed: {
    opacity: 0.92,
  },
  side: {
    flexShrink: 0,
  },
  // The pill's 44pt target is centred on its 36pt face, so the slot sits 4pt lower than the card's padding
  // to put the face on the foot line.
  corner: {
    position: "absolute",
    right: t.space["4"],
    bottom: t.space["2"],
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  title: {
    flexShrink: 1,
    color: t.colors.text,
  },
  description: {
    marginTop: t.space.hair,
  },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    marginTop: t.space["1"],
  },
  footReserve: {
    minHeight: PILL_VISUAL,
    paddingRight: ACTION_RESERVE,
  },
  footText: {
    flexShrink: 1,
  },
}))
