import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { StyleSheet, View } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text, iconMap } from "../typography"
import { ErrorCode, errorCopyKey, type ErrorCodeTable } from "@civfix/contract"
import { type LatLng } from "@civfix/contract/geocode"
import { Button, KeyboardPinnedFooter, KeyboardPinnedSurface, SignInPrompt, useToast } from "../primitives"
import { useCreateCleanup, useAuthState, useRequireAuth, useReport, useUserLocation } from "../data"
import { useCreatePost } from "../data/hooks/posts"
import { buildFeedShareInput, buildOptimisticFeedSharePost } from "./feedShare"
import { useHaptics } from "../capabilities"
import { announce } from "../announce"
import { useNavStore } from "../nav"
import { PLAIN_SCROLL_HOST, ScrollHostProvider, useScrollHost } from "../shell/ScrollHost"
import { makeKeyboardAwareScrollHost } from "../shell/KeyboardAwareScroll"
import { useT } from "../i18n"
import { pushCleanup } from "../nav/verbs"
import { useCleanupDraft } from "./cleanupDraftStore"
import { useLinkedReportCards } from "./linkedReportCards"
import {
  commitHostDraftMount,
  isGenuineHostExit,
  planHostDraftMount,
  type HostDraftMountPlan,
  type HostSeedPoint,
} from "./cleanupDraftExit"
import { stackAfterFlowPublished } from "./composerCreateFlow"
import { useDroppedPin } from "../map/droppedPinStore"
import { CleanupForm } from "./CleanupForm"
import {
  emptyCleanupForm,
  isCleanupFormComplete,
  missingCleanupFields,
  type CleanupFormValue,
  type MissingEventField,
} from "./cleanupFormModel"
import { composeEventAddress } from "./eventAddressField"
import { formEndInstantMs, formInstantMs, isScheduleInFutureInZone } from "./calendarModel"
import { buildSlotInputs, isBlankSlotDraft } from "./eventSlotsForm"
import { EventFormSkeleton } from "./eventFormParts"

let draftSeedReportId: string | undefined

const STANDALONE_SCROLL_HOST = makeKeyboardAwareScrollHost(PLAIN_SCROLL_HOST)

function mergeIntoDraft(partial: Partial<CleanupFormValue>) {
  useCleanupDraft.getState().merge(partial)
}

const HOST_ERROR_KEYS: ErrorCodeTable<string> = {
  [ErrorCode.VALIDATION]: "error.validation",
  [ErrorCode.RATE_LIMITED]: "error.rateLimited",
  [ErrorCode.UNAUTHORIZED]: "error.session",
  [ErrorCode.FORBIDDEN]: "error.session",
}

function hostErrorMessage(err: unknown, t: (key: string) => string): string {
  return t(errorCopyKey(err, HOST_ERROR_KEYS, "error.generic"))
}

function SeedLocationFromReport({ reportId }: { reportId: string }) {
  const query = useReport(reportId)
  const seededRef = useRef(false)
  useEffect(() => {
    if (seededRef.current) return
    const report = query.data
    if (!report) return
    seededRef.current = true
    const draft = useCleanupDraft.getState()
    const v = draft.value
    if (!v || v.coords) return
    const addr = report.addr?.trim() ?? ""
    draft.patch({
      ...v,
      coords: { lat: report.lat, lng: report.lng },
      addrQuery: v.addrQuery.trim().length > 0 ? v.addrQuery : addr,
    })
  }, [query.data])
  return null
}

interface HostSeed {
  seedReportId?: string
  seedPoint?: HostSeedPoint
  seedOrganizationId?: string
}

/**
 * The persistent draft behind the form. The mount is PLANNED in render (so the first paint already shows the
 * merged draft) and COMMITTED in an effect; a genuine exit clears it, a forward drill-down keeps it.
 */
function useHostDraft({ seedReportId, seedPoint, seedOrganizationId }: HostSeed) {
  const [mountPlan] = useState<HostDraftMountPlan>(() => {
    const initial: CleanupFormValue = seedPoint
      ? {
          ...emptyCleanupForm(seedReportId, seedOrganizationId),
          coords: { lat: seedPoint.lat, lng: seedPoint.lng },
        }
      : emptyCleanupForm(seedReportId, seedOrganizationId)
    const { active, value } = useCleanupDraft.getState()
    return planHostDraftMount({ active, value }, seedReportId, draftSeedReportId, initial, seedPoint)
  })
  const startedFresh = mountPlan.startedFresh
  const [draftCommitted, setDraftCommitted] = useState(false)
  useEffect(() => {
    commitHostDraftMount(useCleanupDraft.getState(), mountPlan)
    draftSeedReportId = mountPlan.seedReportId
    setDraftCommitted(true)
  }, [mountPlan])
  const liveDraft = useCleanupDraft((s) => s.value)
  const blankForm = useMemo(
    () => emptyCleanupForm(seedReportId, seedOrganizationId),
    [seedReportId, seedOrganizationId],
  )
  const form = (draftCommitted ? liveDraft : mountPlan.value) ?? blankForm

  useEffect(() => {
    return () => {
      if (isGenuineHostExit(useNavStore.getState().stack)) {
        useCleanupDraft.getState().clear()
        useLinkedReportCards.getState().clear()
        draftSeedReportId = undefined
      }
    }
  }, [])

  return { mountPlan, startedFresh, draftCommitted, form }
}

function usePublishEvent(form: CleanupFormValue, standalone: CreateCleanupStandaloneHost | undefined) {
  const { t } = useT("event-create")
  const { t: tShare } = useT("event-form")
  const create = useCreateCleanup()
  const createPostAsync = useCreatePost().mutateAsync
  const toast = useToast()
  const haptics = useHaptics()
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    if (submitError) announce(t("announce.publishFailed", { error: submitError }))
  }, [submitError, t])

  const canPublish =
    isCleanupFormComplete(form) &&
    form.date != null &&
    form.time != null &&
    isScheduleInFutureInZone(form.date, form.time, form.timezone) &&
    !create.isPending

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

  const publishing = useRef(false)
  const onPublish = useCallback(() => {
    // `canPublish` reads `create.isPending`, which only flips on the next render, so a second tap
    // landing before it would start a second create.
    if (publishing.current) return
    if (!canPublish || !form.coords || !scheduledAt || !endsAt) return
    setSubmitError(null)
    const verifiedAddress = composeEventAddress({
      address: form.address,
      addressSource: form.addressSource,
      spot: form.spot,
      near: (line) => tShare("address.near", { address: line }),
    })
    if (!verifiedAddress) return
    const linkedReportIds =
      form.eventKind === "cleanup" && form.linkedReportIds.length > 0 ? form.linkedReportIds : undefined
    const slots = buildSlotInputs(form.slots)
    const { idempotencyKey } = useCleanupDraft.getState()
    publishing.current = true
    create.mutate(
      {
        title: form.title.trim(),
        type: "site",
        eventKind: form.eventKind,
        lat: form.coords.lat,
        lng: form.coords.lng,
        scheduledAt: scheduledAt.toISOString(),
        endsAt: endsAt.toISOString(),
        timezone: form.timezone,
        address: verifiedAddress.address,
        addressSource: verifiedAddress.addressSource,
        ...(form.description.trim().length > 0 ? { description: form.description.trim() } : {}),
        ...(form.bring.length > 0 ? { bring: form.bring } : {}),
        ...(linkedReportIds ? { linkedReportIds } : {}),
        slots,
        ...(form.organizationId ? { organizationId: form.organizationId } : {}),
        ...(form.coverMediaId ? { coverMediaId: form.coverMediaId } : {}),
        ...(idempotencyKey ? { idempotencyKey } : {}),
      },
      {
        onSettled: () => {
          publishing.current = false
        },
        onSuccess: (cleanup) => {
          haptics.success()
          const shareInput = form.shareToFeed
            ? buildFeedShareInput({ enabled: true, caption: form.feedCaption }, { eventId: cleanup.id })
            : null
          if (shareInput) {
            void createPostAsync({
              input: shareInput,
              optimistic: buildOptimisticFeedSharePost({
                author: cleanup.organizer,
                caption: form.feedCaption,
                event: {
                  id: cleanup.id,
                  title: cleanup.title,
                  eventKind: cleanup.eventKind,
                  status: cleanup.status,
                  scheduledAt: cleanup.scheduledAt,
                  lat: cleanup.lat,
                  lng: cleanup.lng,
                  going: cleanup.going,
                  organizer: cleanup.organizer,
                  linkedAt: new Date().toISOString(),
                },
              }),
            }).catch(() => toast.show(tShare("share.event_failed"), { variant: "error" }))
          }
          useCleanupDraft.getState().clear()
          useLinkedReportCards.getState().clear()
          draftSeedReportId = undefined
          useDroppedPin.getState().clear()
          if (standalone) {
            standalone.onComposerReturn()
            return
          }
          const nav = useNavStore.getState()
          const published = stackAfterFlowPublished(nav.stack, {
            kind: "cleanup",
            id: cleanup.id,
            title: cleanup.title,
            lat: cleanup.lat,
            lng: cleanup.lng,
          })
          if (published) nav.setStack(published)
          else pushCleanup(cleanup)
        },
        onError: (err) => {
          haptics.error()
          setSubmitError(hostErrorMessage(err, t))
        },
      },
    )
  }, [canPublish, create, createPostAsync, endsAt, form, haptics, scheduledAt, standalone, t, tShare, toast])

  return { create, submitError, canPublish, onPublish }
}

const MISSING_ORDER: Record<MissingEventField, string> = {
  title: "missing.title",
  date: "missing.date",
  time: "missing.time",
  end: "missing.end",
  where: "missing.where",
  address: "missing.address",
  slots: "missing.slots",
}

/**
 * One line above Publish that names what is still missing, so a disabled button never leaves the host
 * guessing which part of a long form is incomplete.
 */
function MissingLine({ missing }: { missing: readonly MissingEventField[] }) {
  const styles = useStyles()
  const { t } = useT("event-create")
  if (missing.length === 0) return null
  const list = missing.map((field) => t(MISSING_ORDER[field])).join(", ")
  return (
    <Text variant="footnote" style={styles.missing} accessibilityLiveRegion="polite">
      {t("missing.line", { list })}
    </Text>
  )
}

function HostForm({
  seedReportId,
  seedPoint,
  seedOrganizationId,
  standalone,
}: HostSeed & {
  standalone?: CreateCleanupStandaloneHost
}) {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  const { t } = useT("event-create")
  const userLocation = useUserLocation()
  const initialCenter = useMemo<LatLng | null>(
    () => (seedPoint ? { lat: seedPoint.lat, lng: seedPoint.lng } : (userLocation.data ?? null)),
    [seedPoint, userLocation.data],
  )
  const centerSettled = seedPoint != null || !userLocation.isPending

  const { startedFresh, draftCommitted, form } = useHostDraft({
    seedReportId,
    seedPoint,
    seedOrganizationId,
  })
  const setForm = (next: CleanupFormValue) => useCleanupDraft.getState().patch(next)
  useDefaultSlotName(form)

  const { create, submitError, canPublish, onPublish } = usePublishEvent(form, standalone)
  const missing = missingCleanupFields(form)

  return (
    <KeyboardPinnedSurface style={styles.fill}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {seedReportId && startedFresh && draftCommitted ? (
          <SeedLocationFromReport reportId={seedReportId} />
        ) : null}

        <CleanupForm
          value={form}
          onChange={setForm}
          onPatch={mergeIntoDraft}
          initialCenter={initialCenter}
          centerSettled={centerSettled}
          showFeedShare
          feedShareBusy={create.isPending}
        />
      </ScrollView>

      <KeyboardPinnedFooter style={styles.footer}>
        {submitError ? (
          <Text variant="footnote" style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {submitError}
          </Text>
        ) : (
          <MissingLine missing={missing} />
        )}
        {/* While publishing the button keeps its words ("Publishing…"), never a lone spinner in an empty pill. */}
        <Button
          label={create.isPending ? t("publish.pending") : t("publish.label")}
          onPress={onPublish}
          disabled={!canPublish || create.isPending}
        />
      </KeyboardPinnedFooter>
    </KeyboardPinnedSurface>
  )
}

/**
 * Most events need one general slot; naming it up front means a minimal event publishes with no slot
 * typing. Only a slot list nobody touched is filled, so a host who cleared the name keeps it cleared.
 */
function useDefaultSlotName(form: CleanupFormValue) {
  const { t } = useT("event-slots")
  const filled = useRef(false)
  useEffect(() => {
    if (filled.current) return
    filled.current = true
    const first = form.slots[0]
    if (form.slots.length !== 1 || !first || !isBlankSlotDraft(first)) return
    useCleanupDraft.getState().merge({
      slots: [{ ...first, title: t("editor.suggest_general") }],
    })
  }, [form.slots, t])
}

export interface CreateCleanupStandaloneHost {
  onComposerReturn: () => void
}

export interface CreateCleanupBodyProps {
  standalone?: CreateCleanupStandaloneHost
}

export function CreateCleanupBody({ standalone }: CreateCleanupBodyProps = {}) {
  const styles = useStyles()
  const { t } = useT("event-create")
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const navSeedReportId = useNavStore((s) => s.active?.reportId)
  const navSeedLat = useNavStore((s) => s.active?.lat)
  const navSeedLng = useNavStore((s) => s.active?.lng)
  const navSeedOrganizationId = useNavStore((s) => s.active?.organizationId)
  const isStandalone = standalone !== undefined
  const seedReportId = isStandalone ? undefined : navSeedReportId
  const seedOrganizationId = isStandalone ? undefined : navSeedOrganizationId
  const seedPoint = useMemo<HostSeedPoint | undefined>(
    () =>
      !isStandalone && navSeedLat != null && navSeedLng != null
        ? { lat: navSeedLat, lng: navSeedLng }
        : undefined,
    [isStandalone, navSeedLat, navSeedLng],
  )
  const inheritedScrollHost = useScrollHost()
  const scrollHost = isStandalone ? STANDALONE_SCROLL_HOST : inheritedScrollHost

  if (isPending) {
    return (
      <ScrollHostProvider value={scrollHost}>
        <EventFormSkeleton />
      </ScrollHostProvider>
    )
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.stateFill}>
        <SignInPrompt
          icon={iconMap.Leaf}
          variant="detail"
          title={t("signIn.title")}
          body={t("signIn.body")}
          onSignIn={() => requireAuth(() => {}, { next: "/host" })}
        />
      </View>
    )
  }

  return (
    <ScrollHostProvider value={scrollHost}>
      <HostForm
        {...(standalone ? { standalone } : {})}
        {...(seedReportId ? { seedReportId } : {})}
        {...(seedPoint ? { seedPoint } : {})}
        {...(seedOrganizationId ? { seedOrganizationId } : {})}
      />
    </ScrollHostProvider>
  )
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
    alignItems: "center",
    justifyContent: "center",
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
