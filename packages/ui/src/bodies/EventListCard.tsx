import React from "react"
import { View, Pressable, StyleSheet, Platform } from "react-native"
import type { ViewStyle } from "react-native"
import type { CleanupDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { eventEndsAtMs } from "@civfix/contract/host"
import {
  focusRingProps,
  makeThemedStyles,
  MIN_TOUCH_TARGET,
  space,
  useTheme,
  webTransition,
} from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { MetaDot, RsvpPill, OrgAffiliationBadge } from "../primitives"
import { DateTile } from "../primitives/DateBadge"
import { useAuthState, useJoinCleanup, useNow } from "../data"
import { useEventWhen, useLocale, useT } from "../i18n"
import { pushCleanup } from "../nav/verbs"
import { useRowHover } from "./rowHover"
import { eventDistanceLabel } from "./eventDistance"
import { hasEventEnded } from "./eventLifecycle"
import { eventCardLead, eventTakesRsvp } from "./eventListCardModel"

const IS_WEB = Platform.OS === "web"

/** Room the card's foot row leaves free for the RSVP pill absolutely placed in its corner. */
const RSVP_PILL_RESERVE = 88

const CARD_RING_INSET = space["4"] + StyleSheet.hairlineWidth
const WEB_CARD_RING: ViewStyle = IS_WEB ? { outlineOffset: CARD_RING_INSET } : {}

export interface EventListCardProps {
  cleanup: CleanupDTO
  onPress?: ((cleanup: CleanupDTO) => void) | undefined
  /** The Events tab's own date tile, or the warmer month-over-day tile search draws. */
  dateTile?: "eventCard" | "searchHit" | undefined
  /** Two lines of what the event is; off where the card sits among other kinds of result. */
  showDescription?: boolean | undefined
  /** Two title lines with the organization badge flowing after the last word, never a reserved column. */
  wrapTitle?: boolean | undefined
  /**
   * Leads the info line with the viewer's part ("Hosting", "Went") or "Cancelled", and offers the RSVP pill
   * only while the viewer can still act on it.
   */
  showRole?: boolean | undefined
}

/**
 * The event list card: a white card with the date tile, the title, when and where, what it is, how many
 * are going and the RSVP pill in its corner. The Events tab draws it as is; search opts into the role-led
 * info line.
 */
export const EventListCard = React.memo(function EventListCard({
  cleanup,
  onPress = pushCleanup,
  dateTile = "eventCard",
  showDescription = true,
  wrapTitle = false,
  showRole = false,
}: EventListCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-list")
  const { t: tProfile } = useT("profile-view")
  const { locale } = useLocale()
  const when = useEventWhen(cleanup)
  const { day, month } = eventChip(cleanup.scheduledAt, locale, when.timeZone)
  const join = useJoinCleanup(cleanup.id)
  const dist = eventDistanceLabel(cleanup.dist, locale)
  const where = cleanup.address?.trim()
  const blurb = showDescription ? cleanup.description?.trim() : undefined
  const { hovered, hoverProps } = useRowHover()
  const now = useNow(0, { boundaryAt: eventEndsAtMs(cleanup) })
  const viewerId = useAuthState().user?.id ?? null
  const ended = hasEventEnded(cleanup, now)
  const showPill = !showRole || eventTakesRsvp(cleanup, viewerId, ended)
  const lead = showRole ? eventCardLead(cleanup, viewerId, ended) : null
  const leadText = !lead
    ? null
    : lead.kind === "cancelled"
      ? t("enums:eventStatus.cancelled")
      : tProfile(lead.key)
  const going = t("card.going", { count: cleanup.going })
  const a11yLabel = showRole
    ? [cleanup.title, leadText, `${when.dow} ${when.timeWithZone}`, where, going, dist]
        .filter(Boolean)
        .join(", ")
    : t("card.a11y", { title: cleanup.title, count: cleanup.going })

  return (
    <View {...hoverProps} style={[styles.card, webTransition, hovered ? styles.cardHovered : null]}>
      <Pressable
        onPress={() => onPress(cleanup)}
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        {...focusRingProps}
        style={({ pressed }) => [
          styles.cardTap,
          WEB_CARD_RING,
          pressed ? styles.cardPressed : null,
        ]}
      >
        <DateTile variant={dateTile} day={day} month={month} />

        <View style={styles.meta}>
          {wrapTitle ? (
            <Text style={styles.title} numberOfLines={2}>
              {cleanup.title}
              {cleanup.organization ? (
                <>
                  {"\u00a0"}
                  <OrgAffiliationBadge
                    organization={cleanup.organization}
                    size="sm"
                    interactive={false}
                  />
                </>
              ) : null}
            </Text>
          ) : (
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={1}>
                {cleanup.title}
              </Text>
              {cleanup.organization ? (
                <OrgAffiliationBadge
                  organization={cleanup.organization}
                  size="sm"
                  interactive={false}
                />
              ) : null}
            </View>
          )}

          {showRole ? (
            <Text style={[styles.subText, styles.infoLine]} numberOfLines={1}>
              {leadText ? (
                <Text
                  style={[
                    styles.lead,
                    {
                      color:
                        lead?.kind === "cancelled" ? th.colors.dangerInk : th.colors.successInk,
                    },
                  ]}
                >
                  {leadText}
                </Text>
              ) : null}
              {leadText ? " · " : null}
              {[when.dow, when.timeWithZone, where].filter(Boolean).join(" · ")}
            </Text>
          ) : (
            <View style={styles.sub}>
              <Icon icon={iconMap.Clock} size={12} color={th.colors.textSubtle} />
              <Text style={styles.subText} numberOfLines={1}>
                {when.dow}
              </Text>
              <MetaDot style={styles.metaDot} />
              <Text style={styles.subText} numberOfLines={1}>
                {when.timeWithZone}
              </Text>
              {where ? (
                <>
                  <MetaDot style={styles.metaDot} />
                  <Text style={[styles.subText, styles.subWhere]} numberOfLines={1}>
                    {where}
                  </Text>
                </>
              ) : null}
            </View>
          )}

          {blurb ? (
            <Text style={styles.blurb} numberOfLines={2}>
              {blurb}
            </Text>
          ) : null}

          <View
            style={[
              styles.foot,
              showPill ? styles.footReserve : null,
              showPill && !blurb ? styles.footHoldsPill : null,
            ]}
          >
            <View style={styles.cnt}>
              <Icon icon={iconMap.Users} size={13} color={th.colors.textSubtle} />
              <Text style={[styles.cntText, dist ? styles.cntTextSep : null]} numberOfLines={2}>
                {going}
              </Text>
              {dist ? (
                <View style={styles.cntDistGroup}>
                  <View style={styles.cntSep}>
                    <MetaDot color={th.colors.textMuted} style={styles.metaDot} />
                  </View>
                  <Text style={styles.cntDist} numberOfLines={1}>
                    {dist}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Pressable>
      {showPill ? (
        <View style={styles.rsvpSlot}>
          <RsvpPill
            going={cleanup.joined}
            onToggle={(currentlyGoing) => join.mutate(currentlyGoing)}
            busy={join.isPending}
            ended={ended}
            nextPath={`/cleanups/${cleanup.id}`}
            size="sm"
          />
        </View>
      ) : null}
    </View>
  )
})

export function EventListCardSkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.card}>
      <View style={styles.cardTap}>
        <View style={styles.skelDate} />
        <View style={styles.meta}>
          <View style={[styles.skelLine, { width: "66%" }]} />
          <View style={[styles.skelLine, styles.skelLineSm, { width: "48%" }]} />
          <View style={[styles.skelLine, styles.skelLineSm, { width: "34%" }]} />
        </View>
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.border,
    padding: t.space["4"],
  },
  cardTap: {
    flexDirection: "row",
    gap: t.space["4"],
    borderRadius: t.radius.lg - CARD_RING_INSET,
  },
  cardHovered: {
    backgroundColor: t.colors.surfaceTint,
    borderColor: t.colors.borderStrong,
  },
  cardPressed: {
    opacity: 0.92,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minWidth: 0,
  },
  title: {
    flexShrink: 1,
    fontFamily: t.fontFamily.bodyBold,
    fontSize: t.fontSize["15"],
    lineHeight: 19,
    color: t.colors.text,
  },
  sub: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: t.space["1"],
  },
  subText: {
    flexShrink: 0,
    fontFamily: t.fontFamily.bodyRegular,
    fontSize: t.fontSize["12"],
    color: t.colors.textSubtle,
  },
  subWhere: {
    flexShrink: 1,
  },
  infoLine: {
    flexShrink: 1,
    marginTop: t.space["1"],
    color: t.colors.textMuted,
  },
  lead: {
    fontFamily: t.fontFamily.bodySemiBold,
  },
  blurb: {
    marginTop: t.space["1"],
    fontFamily: t.fontFamily.bodyRegular,
    fontSize: t.fontSize["12"],
    lineHeight: 16,
    color: t.colors.textMuted,
  },
  metaDot: {
    marginHorizontal: 0,
  },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
  },
  footReserve: {
    paddingRight: RSVP_PILL_RESERVE,
  },
  // With no blurb above it the foot row is the only room under the info line, so it grows to the pill's
  // touch target, which is anchored to the same bottom edge, instead of letting the pill ride up over the info line.
  footHoldsPill: {
    minHeight: MIN_TOUCH_TARGET,
    marginTop: space["1"],
  },
  cnt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
    flexWrap: "wrap",
    minWidth: 0,
    overflow: "hidden",
  },
  cntText: {
    flexShrink: 1,
    fontFamily: t.fontFamily.bodySemiBold,
    fontSize: t.fontSize["12"],
    color: t.colors.textMuted,
  },
  cntTextSep: {
    marginRight: 8,
  },
  cntDistGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
  },
  cntSep: {
    position: "absolute",
    left: -8,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  cntDist: {
    flexShrink: 0,
    fontFamily: t.fontFamily.bodySemiBold,
    fontSize: t.fontSize["12"],
    color: t.colors.textMuted,
  },
  rsvpSlot: {
    position: "absolute",
    right: t.space["4"],
    bottom: t.space["4"],
    pointerEvents: "box-none",
  },
  skelDate: {
    width: 50,
    height: 56,
    flexShrink: 0,
    borderRadius: 12,
    backgroundColor: t.colors.bgAlt,
  },
  skelLine: {
    height: 13,
    borderRadius: 7,
    backgroundColor: t.colors.bgAlt,
  },
  skelLineSm: {
    height: 10,
    marginTop: 7,
  },
}))
