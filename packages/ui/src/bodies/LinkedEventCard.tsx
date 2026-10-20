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
import { CheckboxBox } from "../primitives/CheckboxBox"
import { useCleanup, useCleanupAttendees, useJoinCleanup } from "../data"
import { useLocale, useT, useViewerTimeZone } from "../i18n"
import {
  buildLinkedEventCardModel,
  visibleAttendeeSlots,
  type LinkedEventCardModel,
} from "./linkedEventCardModel"
import { hasEventEnded } from "./eventLifecycle"

export type LinkedEventCardVariant = "feed" | "detail"

export interface LinkedEventCardProps {
  event: LinkedEventRef
  cleanup?: CleanupDTO
  onPress?: () => void
  /** `row` is the flat face for pickers: no frame, the list draws the rules between rows. */
  layout?: "strip" | "list" | "row"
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
  const isList = layout !== "strip"

  const card = (
    <View
      style={[
        layout === "row" ? styles.row : styles.card,
        isList ? styles.cardList : styles.cardStrip,
        selectable && selected && layout !== "row" ? styles.selected : null,
        onRemove ? styles.cardRemovable : null,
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
          <Text variant="footnote" numeric numberOfLines={1}>
            {model.scheduleLabel}
          </Text>
          <Text variant="footnote" numberOfLines={1}>
            {model.locationLabel}
          </Text>
        </View>

        {selectable ? <CheckboxBox checked={selected} /> : null}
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
        style={({ pressed }) => [styles.removeButton, webCursor(false), pressed ? styles.pressed : null]}
      >
        <Icon icon={iconMap.Close} size="sm" color={th.colors.text2} />
      </Pressable>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  row: {
    paddingVertical: t.space["3"],
  },
  cardStrip: {
    width: 292,
  },
  cardList: {
    width: "100%",
  },
  cardRemovable: {
    paddingRight: MIN_TOUCH_TARGET,
  },
  selected: {
    borderColor: t.colors.action,
  },
  eventTarget: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    borderRadius: t.radius.md,
  },
  hovered: {
    opacity: 0.86,
  },
  pressed: {
    opacity: 0.72,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  title: {
    ...t.type.headline,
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
  removeWrap: {
    position: "relative",
  },
  removeWrapList: {
    width: "100%",
    position: "relative",
  },
  removeButton: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
}))
