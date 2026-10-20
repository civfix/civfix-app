import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { View, Pressable, StyleSheet, Animated, Easing } from "react-native"
import { motion, makeThemedStyles, useTheme, focusRingProps } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { MIN_TOUCH_TARGET } from "../theme/touchTarget"
import { useReducedMotion } from "../theme/useReducedMotion"
import { Avatar } from "../primitives"
import { useAuthState, useCleanupAttendees, useEventHours } from "../data"
import { useNavStore } from "../nav"
import { useLocale, useT } from "../i18n"
import { timeRangeLabel } from "@civfix/contract/datetime"
import { formatHoursDisplay } from "./formatHours"
import { hoursReceiptState, type HoursReceiptState } from "./eventLifecycle"
import { slotWindow } from "./eventSlotsModel"
import { LogHoursEditor, type LoggedHoursEntry } from "./LogHoursEditor"
import { hoursRowSubject, type HoursCleanup } from "./hoursEntries"

export interface EventHoursBlockProps {
  cleanupId: string
  cleanup: HoursCleanup
  actsAsHost: boolean
  joined: boolean
}

export function EventHoursBlock({
  cleanupId,
  cleanup,
  actsAsHost,
  joined,
}: EventHoursBlockProps) {
  const { user } = useAuthState()
  const hoursQuery = useEventHours(cleanupId)
  const data = hoursQuery.data
  const entries = useMemo<readonly LoggedHoursEntry[]>(() => data?.entries ?? [], [data])

  if (actsAsHost) {
    if (data === undefined && !hoursQuery.isError) return null
    return (
      <FadeUp>
        <HostHours cleanupId={cleanupId} cleanup={cleanup} entries={entries} />
      </FadeUp>
    )
  }

  const myEntry = user ? entries.find((entry) => entry.userId === user.id) : undefined
  const state = hoursReceiptState({
    status: "done",
    actsAsHost,
    joined,
    myHours: myEntry ? myEntry.hours : null,
    anyLogged: data?.anyLogged ?? false,
  })
  if (state === "hidden") return null
  const mineSlot = cleanup.slots.find((slot) => slot.mine === true)
  const window = mineSlot ? slotWindow(mineSlot) : null
  return (
    <FadeUp>
      <AttendeeReceipt
        state={state}
        hours={myEntry?.hours ?? 0}
        timeZone={cleanup.timezone ?? undefined}
        {...(mineSlot && window
          ? { shift: { title: mineSlot.title, start: window.start, end: window.end } }
          : {})}
      />
    </FadeUp>
  )
}

function fadeUpTiming(value: Animated.Value, toValue: number): Animated.CompositeAnimation {
  return Animated.timing(value, {
    toValue,
    duration: motion.fadeUp.duration,
    easing: Easing.bezier(...motion.fadeUp.easing),
    useNativeDriver: true,
  })
}

function FadeUp({ children }: { children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current
  const translateY = useRef(new Animated.Value(motion.fadeUp.distance)).current
  // Unanswered (null) plays the rise; a later "reduce" answer settles it at once, fade untouched.
  const reduceMotion = useReducedMotion() === true

  useEffect(() => {
    fadeUpTiming(opacity, 1).start()
    return () => opacity.stopAnimation()
  }, [opacity])

  useEffect(() => {
    if (reduceMotion) {
      translateY.stopAnimation()
      translateY.setValue(0)
      return
    }
    fadeUpTiming(translateY, 0).start()
    return () => translateY.stopAnimation()
  }, [reduceMotion, translateY])

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>{children}</Animated.View>
  )
}

function HostHours({
  cleanupId,
  cleanup,
  entries,
}: {
  cleanupId: string
  cleanup: HoursCleanup
  entries: readonly LoggedHoursEntry[]
}) {
  const [editing, setEditing] = useState(false)
  const stopEditing = useCallback(() => setEditing(false), [])
  const startEditing = useCallback(() => setEditing(true), [])

  if (entries.length === 0) return <LogHoursEditor cleanupId={cleanupId} cleanup={cleanup} />
  if (editing) {
    return (
      <LogHoursEditor
        cleanupId={cleanupId}
        cleanup={cleanup}
        initialEntries={entries}
        openOnMount
        onClose={stopEditing}
      />
    )
  }
  return <HoursSummaryCard cleanupId={cleanupId} entries={entries} onEdit={startEditing} />
}

function HoursSummaryCard({
  cleanupId,
  entries,
  onEdit,
}: {
  cleanupId: string
  entries: readonly LoggedHoursEntry[]
  onEdit: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-detail")
  const { locale } = useLocale()
  const { user } = useAuthState()
  const attendeesQuery = useCleanupAttendees(cleanupId)
  const attendees = attendeesQuery.data?.attendees
  const rosterSettled = attendees !== undefined || attendeesQuery.isError

  const byId = useMemo(
    () => new Map((attendees ?? []).map((attendee) => [attendee.id, attendee])),
    [attendees],
  )
  const total = useMemo(() => entries.reduce((sum, entry) => sum + entry.hours, 0), [entries])

  return (
    <View style={styles.card}>
      <Text variant="captionStrong" style={styles.eyebrow}>{t("log_hours.summary_eyebrow")}</Text>

      <View style={styles.totalRow}>
        <View style={styles.tile}>
          <Icon icon={iconMap.Award} size="sm" color={th.colors.success} />
        </View>
        <View style={styles.totalCol}>
          <Text variant="headline" style={styles.totalValue}>
            {t("log_hours.summary_total", { hours: formatHoursDisplay(total, locale) })}
          </Text>
          <Text variant="caption" style={styles.totalCount}>
            {t("log_hours.summary_count", { count: entries.length })}
          </Text>
        </View>
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={t("log_hours.summary_edit_a11y")}
          {...focusRingProps}
          style={({ pressed }) => [styles.editTarget, pressed ? styles.pressed : null]}
        >
          <Text variant="footnoteStrong" style={styles.editText}>{t("log_hours.summary_edit")}</Text>
        </Pressable>
      </View>

      {rosterSettled ? (
        <View style={styles.people}>
          {entries.map((entry) => {
            const subject = hoursRowSubject(entry, byId)
            const attendee = subject.kind === "attendee" ? subject.attendee : undefined
            const name = attendee
              ? user && attendee.id === user.id
                ? t("going.you")
                : attendee.name
              : subject.kind === "official"
                ? t("log_hours.row_official")
                : t("log_hours.row_unknown")
            return (
              <View key={entry.userId} style={styles.personRow}>
                <Avatar
                  name={name}
                  seed={entry.userId}
                  photoUrl={attendee?.avatarUrl ?? null}
                  gradient={attendee?.avatar ?? null}
                  size={24}
                />
                <Text variant="footnoteStrong" style={styles.personName} numberOfLines={1}>
                  {name}
                </Text>
                <Text variant="footnoteStrong" style={styles.personHours}>
                  {t("volunteer-hours:ledger.hours_unit", { count: entry.hours, hours: formatHoursDisplay(entry.hours, locale) })}
                </Text>
              </View>
            )
          })}
        </View>
      ) : null}
    </View>
  )
}

function AttendeeReceipt({
  state,
  hours,
  shift,
  timeZone,
}: {
  state: HoursReceiptState
  hours: number
  shift?: { title: string; start: Date; end: Date }
  timeZone: string | undefined
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-detail")
  const { locale } = useLocale()
  const onOpenHours = useCallback(() => {
    useNavStore.getState().push({ kind: "profile", profileTab: "hours" })
  }, [])

  if (state === "credited") {
    const label = formatHoursDisplay(hours, locale)
    const range = shift
      ? timeRangeLabel(shift.start.toISOString(), shift.end.toISOString(), locale, timeZone)
      : null
    const vars = shift && range ? { hours: label, slot: shift.title, range } : { hours: label }
    return (
      <Pressable
        onPress={onOpenHours}
        accessibilityRole="button"
        accessibilityLabel={t(range ? "receipt.credited_shift_a11y" : "receipt.credited_a11y", vars)}
        {...focusRingProps}
        style={({ pressed }) => [styles.credited, pressed ? styles.pressed : null]}
      >
        <Icon icon={iconMap.Award} size="sm" color={th.colors.success} />
        <Text variant="footnoteStrong" style={styles.creditedText}>
          {t(range ? "receipt.credited_shift" : "receipt.credited", vars)}
        </Text>
        <Icon icon={iconMap.ChevronRight} size="sm" color={th.colors.success} />
      </Pressable>
    )
  }

  return (
    <View style={styles.flatRow} accessibilityRole="text">
      <Icon icon={iconMap.Clock} size="sm" color={th.colors.text3} />
      <Text variant="footnote" style={styles.flatRowText}>
        {state === "not-credited" ? t("receipt.not_credited") : t("receipt.pending")}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    marginTop: t.space["3"],
    padding: t.space["4"],
    gap: t.space["2"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  eyebrow: {
    color: t.colors.text3,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  tile: {
    width: 34,
    height: 34,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.fill,
  },
  totalCol: {
    flex: 1,
    minWidth: 0,
  },
  totalValue: {
    color: t.colors.text,
  },
  totalCount: {
    color: t.colors.text2,
  },
  editTarget: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  editText: {
    color: t.colors.text,
  },
  people: {
    gap: t.space["2"],
  },
  personRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  personName: {
    flex: 1,
    minWidth: 0,
    color: t.colors.text,
  },
  personHours: {
    flexShrink: 0,
    color: t.colors.text2,
  },

  credited: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginTop: t.space["3"],
    paddingVertical: t.space["3"],
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
    borderWidth: 1.5,
    borderColor: t.colors.fill,
  },
  creditedText: {
    flex: 1,
    color: t.colors.success,
  },
  flatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginTop: t.space["3"],
  },
  flatRowText: {
    flex: 1,
    color: t.colors.text2,
  },

  pressed: {
    opacity: 0.85,
  },
}))
