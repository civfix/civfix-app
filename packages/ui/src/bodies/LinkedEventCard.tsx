import React, { useMemo, useState } from "react"
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native"
import type { CleanupDTO, LinkedEventRef } from "@civfix/contract"
import {
  MIN_TOUCH_TARGET,
  makeThemedStyles,
  useTheme,
  focusRingProps,
  webCursor,
  webHover,
  webTransition,
} from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { Avatar } from "../primitives/Avatar"
import { RsvpPill } from "../primitives/RsvpPill"
import { DateTile } from "../primitives/DateBadge"
import { useCleanup, useCleanupAttendees, useJoinCleanup } from "../data"
import { useLocale, useT, useViewerTimeZone } from "../i18n"
import {
  buildLinkedEventCardModel,
  buildLinkedEventCardTargetPlan,
  visibleAttendeeSlots,
  type LinkedEventCardModel,
} from "./linkedEventCardModel"
import { hasEventEnded } from "./eventLifecycle"

export type LinkedEventCardVariant = "feed" | "detail"

export interface LinkedEventCardProps {
  event: LinkedEventRef
  cleanup?: CleanupDTO
  onPress?: () => void
  layout?: "strip" | "list"
  selectable?: boolean
  selected?: boolean
  onRemove?: () => void
  timeZone?: string
  variant?: LinkedEventCardVariant
}

const FOOTER_STACK_MIN_WIDTH = 224

function AttendeeStack({
  model,
  showAvatars,
}: {
  model: LinkedEventCardModel
  showAvatars: boolean
}) {
  const styles = useStyles()
  const t = useTheme()
  const visibleCount = visibleAttendeeSlots(model.attendeePreview.length, model.going)

  return (
    <View style={styles.attendeeGroup} accessible={false}>
      {showAvatars ? (
        <View style={styles.avatarStack}>
          {Array.from({ length: visibleCount }).map((_, index) => {
            const attendee = model.attendeePreview[index]
            return attendee ? (
              <View key={attendee.id} style={[styles.avatarShell, index > 0 ? styles.avatarOverlap : null]}>
                <Avatar
                  name={attendee.name}
                  seed={attendee.id}
                  photoUrl={attendee.avatarUrl}
                  gradient={attendee.avatar ?? null}
                  size={22}
                  decorative
                />
              </View>
            ) : (
              <View
                key={`attendee-${index}`}
                style={[
                  styles.attendeePlaceholder,
                  index > 0 ? styles.avatarOverlap : null,
                  index % 2 === 0 ? styles.placeholderCoral : styles.placeholderMoss,
                ]}
              />
            )
          })}
        </View>
      ) : null}
      <Text
        variant="caption"
        color={t.colors.text2}
        numberOfLines={1}
        style={styles.goingText}
      >
        {model.goingLabel}
      </Text>
    </View>
  )
}

function EventCardFooter({
  eventId,
  model,
  loading,
  ended,
}: {
  eventId: string
  model: LinkedEventCardModel
  loading: boolean
  ended: boolean
}) {
  const styles = useStyles()
  const join = useJoinCleanup(eventId)
  const { mutate: mutateJoin } = join
  const [footerWidth, setFooterWidth] = useState<number | null>(null)
  const showAvatars = footerWidth === null || footerWidth >= FOOTER_STACK_MIN_WIDTH
  const onToggle = React.useCallback(
    (currentlyGoing: boolean) => mutateJoin(currentlyGoing),
    [mutateJoin],
  )
  const onLayout = React.useCallback((event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width
    setFooterWidth((current) => (current === width ? current : width))
  }, [])

  return (
    <View style={styles.footerRow} onLayout={onLayout}>
      <AttendeeStack model={model} showAvatars={showAvatars} />
      <RsvpPill
        going={model.rsvpActive}
        onToggle={onToggle}
        nextPath={`/cleanups/${eventId}`}
        busy={join.isPending || loading}
        ended={ended}
        size="md"
      />
    </View>
  )
}

export function LinkedEventCard({
  event,
  cleanup,
  onPress,
  layout = "strip",
  selectable = false,
  selected = false,
  onRemove,
  timeZone,
  variant = "feed",
}: LinkedEventCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const { locale } = useLocale()
  const viewerTimeZone = useViewerTimeZone()
  const { t } = useT("event-card")
  const showControls = variant === "detail" && !selectable
  const detail = useCleanup(cleanup ? undefined : event.id)
  const attendeeQuery = useCleanupAttendees(showControls ? event.id : undefined)
  const liveCleanup = cleanup ?? detail.data
  const address = liveCleanup?.address
  const liveGoing = liveCleanup?.going ?? attendeeQuery.data?.going
  const joined = liveCleanup?.joined
  const attendees = attendeeQuery.data?.attendees
  const model = useMemo(
    () =>
      buildLinkedEventCardModel(event, t, locale, timeZone, {
        viewerTimeZone,
        address,
        going: liveGoing,
        joined,
        attendees,
        showAttendance: showControls,
      }),
    [event, t, locale, timeZone, viewerTimeZone, address, liveGoing, joined, attendees, showControls],
  )
  const isList = layout === "list"
  const targets = buildLinkedEventCardTargetPlan()

  const card = (
    <View
      style={[
        styles.card,
        isList ? styles.cardList : styles.cardStrip,
        selectable && selected ? styles.selected : null,
      ]}
    >
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={selectable ? "checkbox" : "button"}
        accessibilityState={selectable ? { checked: selected } : undefined}
        accessibilityLabel={model.accessibilityLabel}
        {...focusRingProps}
        style={(state) => [
          styles.eventTarget,
          webTransition,
          webCursor(!onPress),
          webHover(state) && onPress ? styles.hovered : null,
          state.pressed && onPress ? styles.pressed : null,
        ]}
      >
        <DateTile day={model.day} month={model.month} />

        <View style={styles.body}>
          <Text variant="headline" numberOfLines={2} style={styles.title}>
            {model.title}
          </Text>
          <Text variant="caption" color={th.colors.text2} numberOfLines={1}>
            {model.scheduleLabel}
          </Text>
          <View style={styles.locationRow}>
            <Icon icon={iconMap.MapPin} size="sm" color={th.colors.text2} />
            <Text
              variant="caption"
              color={th.colors.text2}
              numberOfLines={1}
              style={styles.location}
            >
              {model.locationLabel}
            </Text>
          </View>
        </View>

        {selectable ? (
          <View style={[styles.check, selected ? styles.checkSelected : null]}>
            {selected ? <Icon icon={iconMap.Check} size="sm" color={th.colors.onAction} /> : null}
          </View>
        ) : null}
      </Pressable>

      {showControls ? (
        <EventCardFooter
          eventId={event.id}
          model={model}
          loading={!cleanup && detail.isLoading}
          ended={hasEventEnded(liveCleanup ?? event, Date.now())}
        />
      ) : null}
    </View>
  )

  if (!onRemove) return card

  return (
    <View style={isList ? styles.removeWrapList : styles.removeWrap}>
      {card}
      <Pressable
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel={model.removeAccessibilityLabel}
        {...focusRingProps}
        style={({ pressed }) => [styles.removeButton, targets.removeTarget, pressed ? styles.pressed : null]}
      >
        <View style={[styles.removeVisual, targets.removeVisual]}>
          <Icon icon={iconMap.Close} size="sm" color={th.colors.surface} />
        </View>
      </Pressable>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  cardStrip: {
    width: 292,
  },
  cardList: {
    width: "100%",
  },
  selected: {
    borderWidth: 1.5,
    borderColor: t.colors.action,
    backgroundColor: t.colors.fill,
  },
  eventTarget: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    borderRadius: t.radius.md,
  },
  hovered: {
    opacity: 0.86,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.985 }],
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: t.space["1"],
  },
  title: {
    ...t.type.headline,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  location: {
    flex: 1,
  },
  footerRow: {
    minHeight: MIN_TOUCH_TARGET,
    marginTop: t.space["2"],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: t.space["2"],
  },
  attendeeGroup: {
    minWidth: 0,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  avatarStack: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  avatarShell: {
    width: 24,
    height: 24,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: t.colors.surface,
    backgroundColor: t.colors.surface,
  },
  avatarOverlap: {
    marginLeft: -t.space["2"],
  },
  attendeePlaceholder: {
    width: 24,
    height: 24,
    borderRadius: t.radius.pill,
    borderWidth: 1.5,
    borderColor: t.colors.surface,
  },
  placeholderCoral: {
    backgroundColor: t.colors.fill,
  },
  placeholderMoss: {
    backgroundColor: t.colors.action,
  },
  goingText: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: t.fontFamily.bodySemiBold,
  },
  check: {
    width: 24,
    height: 24,
    flexShrink: 0,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: t.colors.outline,
    backgroundColor: t.colors.surface,
  },
  checkSelected: {
    borderColor: t.colors.action,
    backgroundColor: t.colors.action,
  },
  removeWrap: {
    position: "relative",
  },
  removeWrapList: {
    width: "100%",
    position: "relative",
  },
  removeButton: {
    position: "absolute",
    top: -t.space["4"],
    right: -t.space["4"],
    alignItems: "center",
    justifyContent: "center",
  },
  removeVisual: {
    borderRadius: t.radius.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: t.colors.surface,
    backgroundColor: t.colors.text,
  },
}))
