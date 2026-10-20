import React, { useCallback, useMemo, useState } from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { Button, ListRow, PersonRow, SectionHeader } from "../primitives"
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
      <HostHours cleanupId={cleanupId} cleanup={cleanup} entries={entries} />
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
    <AttendeeReceipt
        state={state}
        hours={myEntry?.hours ?? 0}
        timeZone={cleanup.timezone ?? undefined}
        {...(mineSlot && window
          ? { shift: { title: mineSlot.title, start: window.start, end: window.end } }
          : {})}
    />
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

  const styles = useStyles()
  const { t } = useT("event-detail")
  // One "Hours" section whatever its state: the editor before anything is credited, the people and their
  // hours after, with Edit beside the heading.
  const showSummary = entries.length > 0 && !editing
  return (
    <View style={styles.receipt}>
      <SectionHeader
        title={t("log_hours.section")}
        trailing={
          showSummary ? (
            <Button
              variant="tertiary"
              size="compact"
              edge="end"
              label={t("log_hours.summary_edit")}
              accessibilityLabel={t("log_hours.summary_edit_a11y")}
              onPress={startEditing}
            />
          ) : undefined
        }
      />
      {entries.length === 0 ? (
        <LogHoursEditor cleanupId={cleanupId} cleanup={cleanup} openOnMount />
      ) : editing ? (
        <LogHoursEditor
          cleanupId={cleanupId}
          cleanup={cleanup}
          initialEntries={entries}
          openOnMount
          onClose={stopEditing}
        />
      ) : (
        <HoursSummaryCard cleanupId={cleanupId} entries={entries} />
      )}
    </View>
  )
}

function HoursSummaryCard({
  cleanupId,
  entries,
}: {
  cleanupId: string
  entries: readonly LoggedHoursEntry[]
}) {
  const styles = useStyles()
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
    <View>
      <Text variant="body" style={styles.total}>
        {t("log_hours.summary_line", {
          hours: t("volunteer-hours:ledger.hours_unit", { count: total, hours: formatHoursDisplay(total, locale) }),
          count: entries.length,
        })}
      </Text>
      {rosterSettled
        ? entries.map((entry) => {
            const subject = hoursRowSubject(entry, byId)
            const attendee = subject.kind === "attendee" ? subject.attendee : undefined
            const name = attendee
              ? user && attendee.id === user.id
                ? t("going.you")
                : attendee.name
              : subject.kind === "official"
                ? t("log_hours.row_official")
                : t("log_hours.row_unknown")
            const hours = (
              <Text variant="headline" numeric>
                {t("volunteer-hours:ledger.hours_unit", { count: entry.hours, hours: formatHoursDisplay(entry.hours, locale) })}
              </Text>
            )
            return attendee ? (
              <PersonRow key={entry.userId} person={attendee} nameLabel={name} trailing={hours} />
            ) : (
              <ListRow key={entry.userId} title={name} trailing={hours} inset="none" />
            )
          })
        : null}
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
      <View style={styles.receipt}>
        <SectionHeader title={t("receipt.heading")} />
        <ListRow
          title={t("receipt.credited", { hours: label, count: hours })}
          // A node, not a string: ListRow clamps a string sub to one line, and the shift sentence must wrap.
          sub={
            <Text variant="footnote" style={styles.flatRowText}>
              {range ? t("receipt.shift", vars) : t("receipt.on_profile")}
            </Text>
          }
          chevron
          inset="none"
          onPress={onOpenHours}
          accessibilityLabel={t(range ? "receipt.credited_shift_a11y" : "receipt.credited_a11y", vars)}
        />
      </View>
    )
  }

  return (
    <View style={styles.receipt}>
      <SectionHeader title={t("receipt.heading")} />
      <Text variant="body" style={styles.flatRowText}>
        {state === "not-credited" ? t("receipt.not_credited") : t("receipt.pending")}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  total: {
    color: t.colors.text2,
    marginBottom: t.space["1"],
  },
  receipt: {
    marginTop: t.space["6"],
  },
  flatRowText: {
    color: t.colors.text2,
  },
}))
