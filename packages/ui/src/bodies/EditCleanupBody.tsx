import React, { useCallback, useEffect, useMemo, useState } from "react"
import { StyleSheet, View } from "react-native"
import type { CleanupDTO, UpdateCleanupRequest } from "@civfix/contract"
import { ErrorCode, errorCopyKey, geocodePointKey, type ErrorCodeTable } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { Text, iconMap } from "../typography"
import { Button, EmptyState, KeyboardPinnedFooter, KeyboardPinnedSurface, SignInPrompt } from "../primitives"
import { useCleanup, useUpdateCleanup, useAuthState, useRequireAuth } from "../data"
import { cleanupHostStanding, managesEvent } from "../data/hooks/host"
import { pathForEntry, useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT, viewerTimeZone } from "../i18n"
import {
  formEndInstantMs,
  formInstantMs,
  isScheduleInFutureInZone,
  isScheduleUntouched,
  wallClockToFormDate,
  wallClockToFormTime,
} from "./calendarModel"
import { wallClockInZone } from "@civfix/contract/datetime"
import { CleanupForm } from "./CleanupForm"
import { isCleanupFormComplete, missingCleanupFields, type CleanupFormValue } from "./cleanupFormModel"
import { composeEventAddress } from "./eventAddressField"
import { linkedRefToCardData, useLinkedReportCards } from "./linkedReportCards"
import { useCleanupDraft } from "./cleanupDraftStore"
import { mustPersistEventEnd, seededEndTime } from "./eventWizard"
import { eventCoverChanged } from "./eventCoverModel"
import { EventFormSkeleton } from "./eventFormParts"
import { buildSlotInputs, slotsFromCleanup } from "./eventSlotsForm"

type Translate = (key: string, options?: Record<string, unknown>) => string

const SAVE_ERROR_KEYS: ErrorCodeTable<string> = {
  [ErrorCode.VALIDATION]: "save.error.validation",
  [ErrorCode.RATE_LIMITED]: "save.error.rate_limited",
  [ErrorCode.UNAUTHORIZED]: "save.error.forbidden",
  [ErrorCode.FORBIDDEN]: "save.error.forbidden",
}

function saveErrorMessage(err: unknown, t: Translate): string {
  return t(errorCopyKey(err, SAVE_ERROR_KEYS, "save.error.generic"))
}

function formFromCleanup(cleanup: CleanupDTO): CleanupFormValue {
  const timezone = cleanup.timezone ?? viewerTimeZone()
  const start = wallClockInZone(Date.parse(cleanup.scheduledAt), timezone)
  return {
    organizationId: cleanup.organization?.id ?? null,
    title: cleanup.title,
    description: cleanup.description ?? "",
    eventKind: cleanup.eventKind,
    addrQuery: "",
    spot: "",
    address: cleanup.address ?? "",
    addressSource: cleanup.addressSource ?? (cleanup.address?.trim() ? "manual" : null),
    addressPointKey:
      cleanup.lat != null && cleanup.lng != null
        ? geocodePointKey({ lat: cleanup.lat, lng: cleanup.lng })
        : null,
    coords: cleanup.lat != null && cleanup.lng != null ? { lat: cleanup.lat, lng: cleanup.lng } : null,
    date: wallClockToFormDate(start),
    time: wallClockToFormTime(start),
    endTime: seededEndTime(cleanup, timezone),
    timezone,
    bring: cleanup.bring ?? [],
    slots: slotsFromCleanup(cleanup.slots),
    linkedReportIds: cleanup.eventKind === "cleanup" ? cleanup.linkedReports.map((r) => r.id) : [],
    shareToFeed: false,
    feedCaption: "",
    coverMediaId: null,
    coverPreviewUrl: cleanup.coverUrl ?? null,
  }
}

function EditForm({ cleanup }: { cleanup: CleanupDTO }) {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  const { t: tCreate } = useT("event-create")
  const { t } = useT("event-edit")
  const { t: tForm } = useT("event-form")
  const update = useUpdateCleanup()
  const [form, setForm] = useState<CleanupFormValue>(() => formFromCleanup(cleanup))
  // Save changes waits for a change: the form as first seeded, compared by value.
  const [seededForm] = useState(() => JSON.stringify(formFromCleanup(cleanup)))
  const changed = JSON.stringify(form) !== seededForm
  // The cover the form was seeded from. A refetch mid-edit must not turn an untouched cover field into
  // a change: compared against a newer URL, the seeded null would send a delete of a co-host's cover.
  const [seededCoverUrl] = useState(() => cleanup.coverUrl ?? null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const mergeForm = useCallback(
    (partial: Partial<CleanupFormValue>) => setForm((prev) => ({ ...prev, ...partial })),
    [],
  )

  const linkedReports = cleanup.linkedReports
  useEffect(() => {
    useLinkedReportCards.getState().put(linkedReports.map(linkedRefToCardData))
  }, [linkedReports])

  useEffect(
    () => () => {
      // The card cache also backs an in-progress create draft's links; that draft clears it itself.
      if (!useCleanupDraft.getState().active) useLinkedReportCards.getState().clear()
    },
    [],
  )

  const scheduleUntouched =
    form.date != null &&
    form.time != null &&
    isScheduleUntouched(cleanup.scheduledAt, form.date, form.time, form.timezone)

  const persistEventEnd = mustPersistEventEnd(cleanup, form)

  const canSave =
    isCleanupFormComplete(form, cleanup.slots) &&
    (scheduleUntouched ||
      (form.date != null &&
        form.time != null &&
        isScheduleInFutureInZone(form.date, form.time, form.timezone))) &&
    !update.isPending

  const scheduledAt = useMemo(() => {
    if (!form.date || !form.time) return null
    const at = formInstantMs(form.date, form.time, form.timezone)
    return at === null ? null : new Date(at)
  }, [form.date, form.time, form.timezone])

  const endsAt = useMemo(() => {
    if (!form.date || !form.time || !form.endTime) return null
    const at = formEndInstantMs(form.date, form.time, form.endTime, form.timezone)
    return at === null ? null : new Date(at)
  }, [form.date, form.endTime, form.time, form.timezone])

  const onSave = useCallback(() => {
    if (!canSave || !form.coords || !scheduledAt || !endsAt) return
    setSaveError(null)
    const verifiedAddress = composeEventAddress({
      address: form.address,
      addressSource: form.addressSource,
      spot: form.spot,
      near: (line) => tForm("address.near", { address: line }),
    })
    if (!verifiedAddress) return
    const patch: Omit<UpdateCleanupRequest, "id"> = {
      title: form.title.trim(),
      eventKind: form.eventKind,
      lat: form.coords.lat,
      lng: form.coords.lng,
      scheduledAt: scheduleUntouched ? cleanup.scheduledAt : scheduledAt.toISOString(),
      ...(persistEventEnd ? { endsAt: endsAt.toISOString() } : {}),
      ...(form.timezone !== (cleanup.timezone ?? null) ? { timezone: form.timezone } : {}),
      description: form.description.trim(),
      address: verifiedAddress.address,
      addressSource: verifiedAddress.addressSource,
      bring: form.bring,
      slots: buildSlotInputs(form.slots),
      ...(form.organizationId !== (cleanup.organization?.id ?? null)
        ? { organizationId: form.organizationId }
        : {}),
      ...(form.eventKind === "cleanup" ? { linkedReportIds: form.linkedReportIds } : {}),
      ...(eventCoverChanged(form, seededCoverUrl) ? { coverMediaId: form.coverMediaId } : {}),
    }
    update.mutate(
      { id: cleanup.id, patch },
      {
        onSuccess: () => {
          useNavStore.getState().back()
        },
        onError: (err) => setSaveError(saveErrorMessage(err, t)),
      },
    )
  }, [
    canSave,
    cleanup.id,
    cleanup.organization,
    cleanup.scheduledAt,
    cleanup.timezone,
    endsAt,
    form,
    persistEventEnd,
    scheduleUntouched,
    scheduledAt,
    seededCoverUrl,
    update,
    t,
    tForm,
  ])

  const missing = missingCleanupFields(form, cleanup.slots)

  return (
    <KeyboardPinnedSurface style={styles.fill}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <CleanupForm
          value={form}
          onChange={setForm}
          onPatch={mergeForm}
          centerSettled
          initialCenter={form.coords}
          existingSlots={cleanup.slots}
          eventEndUnsaved={cleanup.endsAt == null}
          scheduleUnchanged={scheduleUntouched}
          currentOrganization={cleanup.organization ?? null}
        />
      </ScrollView>

      <KeyboardPinnedFooter style={styles.footer}>
        {saveError ? (
          <Text variant="footnote" style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {saveError}
          </Text>
        ) : !update.isPending && missing.length > 0 ? (
          <Text variant="footnote" style={styles.missing} accessibilityLiveRegion="polite">
            {tCreate("missing.line", {
              list: missing.map((field) => tCreate(`missing.${field}`)).join(", "),
            })}
          </Text>
        ) : null}
        <Button
          label={update.isPending ? t("save.saving") : t("save.button")}
          onPress={onSave}
          disabled={!canSave || !changed || update.isPending}
        />
      </KeyboardPinnedFooter>
    </KeyboardPinnedSurface>
  )
}

export function EditCleanupBody({ id }: { id: string }) {
  const styles = useStyles()
  const { t } = useT("event-edit")
  const query = useCleanup(id)
  const { user, isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()

  if (isPending || query.isLoading) return <EventFormSkeleton />
  if (!isAuthenticated) {
    return (
      <View style={styles.stateFill}>
        <SignInPrompt
          icon={iconMap.Lock}
          variant="detail"
          title={t("signIn.title")}
          body={t("signIn.body")}
          onSignIn={() => requireAuth(() => {}, { next: pathForEntry({ kind: "edit-cleanup", id }) })}
        />
      </View>
    )
  }
  if (query.isError || !query.data) {
    return (
      <View style={styles.stateFill}>
        <EmptyState
          kind="error"
          variant="detail"
          title={t("unavailable.title")}
          body={t("unavailable.body")}
          onRetry={() => void query.refetch()}
        />
      </View>
    )
  }

  const isHost = managesEvent(cleanupHostStanding(query.data, user?.id ?? null))
  if (!isHost) {
    return (
      <View style={styles.stateFill}>
        <EmptyState
          variant="detail"
          icon={iconMap.Lock}
          title={t("denied.title")}
          body={t("denied.body")}
          cta={{ label: t("denied.open_event"), onPress: () => useNavStore.getState().push({ kind: "cleanup", id }) }}
        />
      </View>
    )
  }

  return <EditForm cleanup={query.data} />
}

const useStyles = makeThemedStyles((t) => ({
  fill: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["8"],
  },
  stateFill: {
    flex: 1,
  },
  footer: {
    gap: t.space["2"],
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["4"],
    backgroundColor: t.colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
  },
  missing: {
    color: t.colors.text2,
  },
  error: {
    color: t.colors.danger,
  },
}))
