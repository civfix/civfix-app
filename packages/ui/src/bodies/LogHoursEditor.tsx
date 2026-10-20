import React, { useCallback, useMemo, useState } from "react"
import { StyleSheet, View } from "react-native"
import type { AttendeeDTO, EventHoursResponse } from "@civfix/contract"
import { MAX_EVENT_HOURS } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { Text, iconMap } from "../typography"
import { AVATAR_SIZE, Avatar, Button, TextField } from "../primitives"
import { useAuthState, useCleanupAttendees, useLogEventHours } from "../data"
import { useLocale, useRelativeTime, useT } from "../i18n"
import { formatHours, formatHoursDisplay } from "./formatHours"
import {
  buildHoursEntries,
  hoursDraftValid,
  plannedEventHours,
  seedHoursDrafts,
  suggestedHoursFor,
  type HoursCleanup,
} from "./hoursEntries"

export type LoggedHoursEntry = EventHoursResponse["entries"][number]

export interface LogHoursEditorProps {
  cleanupId: string
  cleanup: HoursCleanup
  initialEntries?: readonly LoggedHoursEntry[]
  openOnMount?: boolean
  onClose?: () => void
}

export function LogHoursEditor({
  cleanupId,
  cleanup,
  initialEntries,
  openOnMount = false,
  onClose,
}: LogHoursEditorProps) {
  const styles = useStyles()
  const { t } = useT("event-detail")
  const { user } = useAuthState()
  const logHours = useLogEventHours()
  const attendeesQuery = useCleanupAttendees(cleanupId)
  const roster: AttendeeDTO[] = useMemo(
    () => attendeesQuery.data?.attendees ?? [],
    [attendeesQuery.data],
  )
  const viewerId = user?.id
  const attendees = useMemo(
    () => (viewerId ? roster.filter((a) => a.id !== viewerId) : roster),
    [roster, viewerId],
  )
  const viewerOnRoster = !!viewerId && roster.some((a) => a.id === viewerId)

  const seeded = useMemo(() => seedHoursDrafts(initialEntries ?? []), [initialEntries])
  const hasLoggedRows = (initialEntries?.length ?? 0) > 0
  const loggedAtById = useMemo(() => {
    const map: Record<string, string> = {}
    for (const entry of initialEntries ?? []) map[entry.userId] = entry.loggedAt
    return map
  }, [initialEntries])

  const planned = plannedEventHours(cleanup)
  const plannedDraft = planned === null ? "" : formatHours(planned)
  const suggestionById = useMemo(() => {
    const map = new Map<string, { hours: number; slotTitle: string }>()
    for (const attendee of attendees) {
      const suggestion = suggestedHoursFor(attendee, cleanup)
      if (suggestion && suggestion.slotTitle !== null) {
        map.set(attendee.id, { hours: suggestion.hours, slotTitle: suggestion.slotTitle })
      }
    }
    return map
  }, [attendees, cleanup])

  const [open, setOpen] = useState(openOnMount)
  const [defaultHoursDraft, setDefaultHoursDraft] = useState(plannedDraft)
  const [hoursDrafts, setHoursDrafts] = useState<Record<string, string>>(seeded)
  const [saveFailed, setSaveFailed] = useState(false)

  const defaultDraftValid = hoursDraftValid(defaultHoursDraft, MAX_EVENT_HOURS)
  const anyRowInvalid = attendees.some(
    (a) => !hoursDraftValid(hoursDrafts[a.id] ?? "", MAX_EVENT_HOURS),
  )
  const entries = useMemo(
    () =>
      buildHoursEntries(
        attendees.map((a) => a.id),
        hoursDrafts,
        MAX_EVENT_HOURS,
      ),
    [attendees, hoursDrafts],
  )

  const onOpen = useCallback(() => {
    setDefaultHoursDraft(plannedDraft)
    setHoursDrafts(seeded)
    setOpen(true)
  }, [plannedDraft, seeded])
  const onCancel = useCallback(() => {
    if (logHours.isPending) return
    setOpen(false)
    onClose?.()
  }, [logHours.isPending, onClose])
  const onApplyDefault = useCallback(() => {
    if (defaultHoursDraft.trim().length === 0 || !defaultDraftValid) return
    setHoursDrafts(
      Object.fromEntries(
        attendees.map((a) => {
          const suggestion = suggestionById.get(a.id)
          return [a.id, suggestion ? formatHours(suggestion.hours) : defaultHoursDraft]
        }),
      ),
    )
  }, [attendees, defaultHoursDraft, defaultDraftValid, suggestionById])
  const onChangeRow = useCallback((userId: string, value: string) => {
    setHoursDrafts((prev) => ({ ...prev, [userId]: value }))
  }, [])
  const onSubmit = useCallback(() => {
    if (!entries) return
    logHours.mutate(
      { id: cleanupId, entries },
      {
        // The summary that replaces the editor is the confirmation; a failure stays under the buttons.
        onSuccess: () => {
          setSaveFailed(false)
          setOpen(false)
          setDefaultHoursDraft("")
          setHoursDrafts({})
          onClose?.()
        },
        onError: () => setSaveFailed(true),
      },
    )
  }, [entries, logHours, cleanupId, onClose])

  if (!open) {
    return (
      <View style={styles.openRow}>
        <Button
          variant="secondary"
          icon={iconMap.Clock}
          label={t("log_hours.action")}
          accessibilityLabel={t("log_hours.action_a11y")}
          onPress={onOpen}
        />
      </View>
    )
  }

  return (
    <View style={styles.editor}>
      <View style={styles.defaultRow}>
        <TextField
          containerStyle={styles.defaultField}
          label={t("log_hours.default_label")}
          keyboardType="decimal-pad"
          value={defaultHoursDraft}
          onChangeText={setDefaultHoursDraft}
          editable={!logHours.isPending}
          accessibilityLabel={t("log_hours.default_a11y")}
        />
        <Button
          variant="secondary"
          label={t("log_hours.apply_all")}
          accessibilityLabel={t("log_hours.apply_all_a11y")}
          onPress={onApplyDefault}
          disabled={logHours.isPending || defaultHoursDraft.trim().length === 0 || !defaultDraftValid}
        />
      </View>
      <Text variant="footnote" style={styles.hint}>
        {hasLoggedRows ? t("log_hours.blank_hint_edit") : t("log_hours.blank_hint")}
      </Text>
      {attendees.length === 0 ? (
        <Text variant="footnote" style={styles.hint}>
          {attendeesQuery.isLoading ? t("log_hours.loading_roster") : t("log_hours.empty_roster")}
        </Text>
      ) : (
        <View>
          {attendees.map((a) => (
            <HoursRow
              key={a.id}
              attendee={a}
              draft={hoursDrafts[a.id] ?? ""}
              loggedAt={loggedAtById[a.id]}
              suggestion={suggestionById.get(a.id)}
              pending={logHours.isPending}
              onChangeRow={onChangeRow}
            />
          ))}
        </View>
      )}
      {anyRowInvalid ? (
        <Text variant="footnote" style={styles.error}>{t("log_hours.invalid", { max: MAX_EVENT_HOURS })}</Text>
      ) : null}
      {viewerOnRoster ? <Text variant="footnote" style={styles.hint}>{t("log_hours.self_note")}</Text> : null}
      {saveFailed ? (
        <Text variant="footnote" style={styles.error} accessibilityRole="alert">{t("log_hours.error_toast")}</Text>
      ) : null}
      <View style={styles.actions}>
        {/* Only an editor opened over saved hours has somewhere to go back to; the first log is the section itself. */}
        {onClose ? (
          <Button
            variant="secondary"
            label={t("log_hours.cancel")}
            accessibilityLabel={t("log_hours.cancel_a11y")}
            onPress={onCancel}
            disabled={logHours.isPending}
          />
        ) : null}
        <Button
          label={t("log_hours.save")}
          accessibilityLabel={t("log_hours.save_a11y")}
          onPress={onSubmit}
          loading={logHours.isPending}
          disabled={logHours.isPending || !entries}
        />
      </View>
    </View>
  )
}

const HoursRow = React.memo(function HoursRow({
  attendee,
  draft,
  loggedAt,
  suggestion,
  pending,
  onChangeRow,
}: {
  attendee: AttendeeDTO
  draft: string
  loggedAt: string | undefined
  suggestion: { hours: number; slotTitle: string } | undefined
  pending: boolean
  onChangeRow: (userId: string, value: string) => void
}) {
  const styles = useStyles()
  const { t } = useT("event-detail")
  const { locale } = useLocale()
  const { relative } = useRelativeTime()
  const rowInvalid = !hoursDraftValid(draft, MAX_EVENT_HOURS)
  return (
    <View style={styles.row}>
      <Avatar
        name={attendee.name}
        seed={attendee.id}
        photoUrl={attendee.avatarUrl ?? null}
        gradient={attendee.avatar ?? null}
        size={AVATAR_SIZE.row}
      />
      <View style={styles.rowMain}>
        <Text variant="headline" numberOfLines={1}>
          {attendee.name}
        </Text>
        {suggestion ? (
          <Text
            variant="footnote"
            style={styles.rowSub}
            numberOfLines={1}
            onPress={pending ? undefined : () => onChangeRow(attendee.id, formatHours(suggestion.hours))}
            accessibilityRole="button"
            accessibilityLabel={t("log_hours.suggest_chip_a11y", {
              hours: formatHoursDisplay(suggestion.hours, locale),
              slot: suggestion.slotTitle,
              name: attendee.name,
            })}
          >
            {t("log_hours.suggest_chip", {
              hours: formatHoursDisplay(suggestion.hours, locale),
              slot: suggestion.slotTitle,
            })}
          </Text>
        ) : loggedAt ? (
          <Text variant="footnote" style={styles.rowSub} numberOfLines={1}>
            {t("log_hours.row_logged", { ago: relative(loggedAt) })}
          </Text>
        ) : null}
      </View>
      <TextField
        containerStyle={styles.rowField}
        keyboardType="decimal-pad"
        value={draft}
        onChangeText={(v) => onChangeRow(attendee.id, v)}
        editable={!pending}
        invalid={rowInvalid}
        accessibilityLabel={t("log_hours.row_a11y", { name: attendee.name })}
      />
    </View>
  )
})

const useStyles = makeThemedStyles((t) => ({
  openRow: {
    flexDirection: "row",
  },
  editor: {
    gap: t.space["3"],
  },
  defaultRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: t.space["2"],
  },
  defaultField: {
    flex: 1,
    width: "auto",
  },
  // The person-row metrics (40pt face, 64pt row, hairline), with the hours field as the one trailing control.
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 64,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  rowMain: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  rowSub: {
    color: t.colors.text2,
  },
  rowField: {
    width: 88,
  },
  hint: {
    color: t.colors.text2,
  },
  error: {
    color: t.colors.danger,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: t.space["2"],
  },
}))
