import React, { useCallback } from "react"
import { StyleSheet, View } from "react-native"
import type { CleanupDTO, EventInsights, EventPhase } from "@civfix/contract"
import { eventWhenLabel } from "@civfix/contract/datetime"
import { eventPhase, eventEndsAtMs, hostStage, nextEventBoundaryMs, type HostStage } from "@civfix/contract/host"
import { makeThemedStyles, useTheme } from "../../theme"
import { Text, iconMap } from "../../typography"
import {
  Button,
  ListRow,
  SectionHeader,
  shareLink,
  useToast,
} from "../../primitives"
import { useScannerAvailable } from "../../primitives/useScannerAvailable"
import { cleanupSharePath } from "../../primitives/cleanupSharePath"
import { managePath } from "../../primitives/externalUrls"
import { consoleReachable, openConsolePath } from "../../primitives/consoleReach"
import { useOpenExternal } from "../../capabilities"
import { useAuthState, useCleanup, useEventBoundaryRefresh, useNow } from "../../data"
import { cleanupHostStanding, useEventInsights } from "../../data/hooks/host"
import { useLocale, useRelativeTime, useT, useViewerTimeZone } from "../../i18n"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { EventRosterBlock } from "./EventRosterBlock"
import { HostAnnouncementsBlock } from "./HostAnnouncementsBlock"
import { RowsSkeleton } from "./HostSkeletons"
import { HostModeSheets } from "./HostModeSheets"
import { useHostSheetActions } from "./useHostSheetActions"
import { useHostSheetsOpen } from "./useHostSheetsOpen"
import { HostBodyState } from "./HostBodyState"
import { ShiftRow } from "./ShiftRow"
import { slotDisplayOrder } from "../eventSlotsModel"
import { linkSheetMode } from "../linkReportsModel"
import { hostFactsLine, hostStatusWhen } from "./hostModeCopy"
import {
  hostButtons,
  hostManageRows,
  hostSurfaceCapabilities,
  type HostButtonKey,
  type HostManageRowKey,
} from "./hostSurfaceModel"

const PHASE_TICK_MS = 60_000

/** The column the event page reads in; host tools sit in the same frame on a wide window. */
const HOST_COLUMN_MAX = 672

// Every host action carries its glyph, the same glyph the event page's action row gives the same action.
const BUTTON_ICONS: Record<HostButtonKey, typeof iconMap.Share> = {
  share: iconMap.Share,
  announce: iconMap.Megaphone,
  chat: iconMap.MessageCircle,
  edit: iconMap.Pencil,
  check_in: iconMap.QrCode,
  scan: iconMap.ScanLine,
  walkup: iconMap.UserPlus,
  log_hours: iconMap.Clock,
  mark_no_shows: iconMap.UserX,
  duplicate: iconMap.Copy,
}

function StatusLine({ phase, when }: { phase: EventPhase; when: string | null }) {
  const th = useTheme()
  const { t } = useT("host-mode")
  const color = phase === "cancelled" ? th.colors.danger : phase === "ended" ? th.colors.text2 : th.colors.text
  return (
    <Text variant="footnote" numeric>
      <Text variant="footnoteStrong" color={color}>
        {t(phase === "cancelled" ? "status.cancelled" : `phase.${phase}`)}
      </Text>
      {when ? <Text variant="footnote" color={th.colors.text2}>{` · ${when}`}</Text> : null}
    </Text>
  )
}

function HostHead({
  event,
  phase,
  stage,
  now,
  insights,
}: {
  event: CleanupDTO
  phase: EventPhase
  stage: HostStage
  now: number
  insights: EventInsights | undefined
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-mode")
  const { locale } = useLocale()
  const { weekdays } = useRelativeTime()
  const viewerTimeZone = useViewerTimeZone()
  const when = eventWhenLabel(event, { locale, weekdays, viewerTimeZone })
  const facts = hostFactsLine({ phase, event, insights }, t)
  const relative = hostStatusWhen(
    {
      stage,
      now,
      startsAt: Date.parse(event.scheduledAt),
      endsAt: eventEndsAtMs(event),
    },
    t,
  )
  return (
    <View style={styles.head}>
      <Text variant="title2" accessibilityRole="header">
        {event.title}
      </Text>
      <StatusLine phase={phase} when={relative} />
      <View style={styles.whenBlock}>
        <Text variant="headline">{when}</Text>
        {event.address ? (
          <Text variant="footnote" color={th.colors.text2} numberOfLines={2}>
            {event.address}
          </Text>
        ) : null}
      </View>
      {facts ? (
        <Text variant="body" numeric>
          {facts}
        </Text>
      ) : null}
    </View>
  )
}

export function HostModeBody({ id }: { id: string }) {
  const styles = useStyles()
  const { t } = useT("host-mode")
  const { ScrollView } = useScrollHost()
  const toast = useToast()
  const openExternal = useOpenExternal()

  const cleanup = useCleanup(id)
  const viewerId = useAuthState().user?.id ?? null
  const can = hostSurfaceCapabilities(cleanupHostStanding(cleanup.data, viewerId))
  const scannerAvailable = useScannerAvailable()

  const event = cleanup.data
  const clock = event
    ? { status: event.status, scheduledAt: event.scheduledAt, endsAt: event.endsAt ?? null }
    : null
  const boundaryAt = clock === null ? null : nextEventBoundaryMs(clock, Date.now())
  const now = useNow(boundaryAt === null ? 0 : PHASE_TICK_MS, { boundaryAt })
  const clockPhase: EventPhase = clock === null ? "upcoming" : eventPhase(clock, now)
  const stage = clock === null ? "upcoming" : hostStage(clock, now)
  useEventBoundaryRefresh(clock, now, id)

  const insights = useEventInsights(id, {
    enabled: can.viewAnalytics,
    live: clockPhase === "live",
  })
  const phase = insights.data?.phase ?? clockPhase

  const { open: sheetsOpen, openSheet, closeSheet } = useHostSheetsOpen()
  const sheetActions = useHostSheetActions(id, closeSheet)

  const shareTitle = event?.title ?? ""
  const sharePath = cleanupSharePath({ pageSlug: event?.pageSlug, referenceCode: event?.referenceCode, id })

  const onShare = useCallback(() => {
    void shareLink({ title: shareTitle, path: sharePath }).then((result) => {
      if (result !== "copied") return
      toast.show(t("common-share:button.copied"), { variant: "success" })
    })
  }, [sharePath, shareTitle, t, toast])

  const actionFor = useCallback(
    (key: HostButtonKey | HostManageRowKey): (() => void) => {
      switch (key) {
        case "share":
          return onShare
        case "announce":
          return () => useNavStore.getState().push({ kind: "host-announce", id })
        case "chat":
          return () =>
            useNavStore.getState().push({ kind: "thread", id, roomKind: "cleanup", ...(shareTitle ? { title: shareTitle } : {}) })
        case "check_in":
        case "scan":
          return () => useNavStore.getState().push({ kind: "host-checkin", id })
        case "log_hours":
          return () => useNavStore.getState().push({ kind: "host-log-hours", id })
        case "edit":
          return () => useNavStore.getState().push({ kind: "edit-cleanup", id })
        case "team":
          return () => useNavStore.getState().push({ kind: "host-team", id })
        case "analytics":
          return () => useNavStore.getState().push({ kind: "event-analytics", id })
        case "tickets":
          return () => openConsolePath(managePath(id), openExternal)
        case "duplicate":
          return () => openSheet("duplicate")
        case "walkup":
          return () => openSheet("walkup")
        case "mark_no_shows":
          return () => openSheet("noShows")
        case "linked_reports":
          return () => openSheet("linking")
        case "resources":
          return () => openSheet("resources")
        case "cancel":
          return () => openSheet("cancel")
      }
    },
    [id, onShare, openExternal, openSheet, shareTitle],
  )

  if (cleanup.isLoading) {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.column}>
          <RowsSkeleton rows={4} />
        </View>
      </ScrollView>
    )
  }

  if (cleanup.isError || !event) {
    return <HostBodyState state="error" t={t} onRetry={() => void cleanup.refetch()} />
  }

  if (!can.viewRoster && !can.checkIn) {
    return <HostBodyState state="denied" t={t} eventId={id} />
  }

  const unmarked = insights.data?.seats.unmarked ?? 0
  const isCleanupEvent = event.eventKind === "cleanup"
  const linkedReportCount = event.linkedReports.length
  const linkMode = linkSheetMode({
    stage,
    canManage: can.manageEvent,
    isCleanup: isCleanupEvent,
    linkedCount: linkedReportCount,
  })
  const buttons = hostButtons({ stage, can, scannerAvailable, unmarked })
  const rows = hostManageRows({
    stage,
    can,
    hasOrganization: !!event.organization,
    consoleReachable,
    linkReports: linkMode !== "hidden",
    shownAsButtons: buttons.map((button) => button.key),
  })
  const slots = event.slots ?? []
  const showSlots = phase !== "cancelled" && (slots.length > 1 || slots.some((slot) => slot.capacity != null))
  const going = insights.data?.seats.registered ?? event.registeredCount ?? 0

  const rowValue = (row: HostManageRowKey): string | undefined => {
    if (row === "linked_reports") return linkedReportCount > 0 ? String(linkedReportCount) : t("row.none")
    if (row === "team" && event.teamCount != null) return String(event.teamCount)
    return undefined
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.column}>
        <HostHead event={event} phase={phase} stage={stage} now={now} insights={insights.data} />

        {buttons.length > 0 ? (
          <View style={styles.actions}>
            {buttons.map((button) => (
              <Button
                key={button.key}
                variant={button.primary ? "primary" : "secondary"}
                size="compact"
                label={t(`button.${button.key}`, { count: unmarked })}
                icon={BUTTON_ICONS[button.key]}
                onPress={actionFor(button.key)}
              />
            ))}
          </View>
        ) : null}

        {showSlots ? (
          <View>
            <SectionHeader title={t("shifts.section")} />
            <View style={styles.slots}>
              {slotDisplayOrder(slots).map((slot) => (
                <ShiftRow key={slot.id} slot={slot} timeZone={event.timezone ?? undefined} />
              ))}
            </View>
          </View>
        ) : null}

        {can.viewRoster ? (
          <View>
            {/* After the event nobody is "going": the list is who signed up (and, cancelled, no longer counts). */}
            <SectionHeader
              title={
                phase === "cancelled"
                  ? t("section.signed_up")
                  : phase === "ended"
                    ? t("section.signed_up_count", { count: going })
                    : t("section.going", { count: going })
              }
            />
            <EventRosterBlock
              cleanupId={id}
              canCheckIn={can.checkIn && phase === "live"}
              checkInsMatter={phase === "live" || phase === "ended"}
              ended={phase === "ended"}
            />
          </View>
        ) : null}

        {can.broadcast ? <HostAnnouncementsBlock cleanupId={id} /> : null}

        {rows.length > 0 ? (
          <View>
            <SectionHeader title={t("section.manage")} />
            {rows.map((row, index) => (
              <React.Fragment key={row}>
                {index > 0 ? <View style={styles.rule} /> : null}
                <ListRow
                  variant="setting"
                  inset="none"
                  title={t(`row.${row}`)}
                  trailing={rowValue(row)}
                  onPress={actionFor(row)}
                  chevron={row !== "cancel" && row !== "tickets" && row !== "duplicate" && row !== "resources"}
                  external={row === "tickets"}
                  destructive={row === "cancel"}
                />
              </React.Fragment>
            ))}
          </View>
        ) : null}
      </View>

      <HostModeSheets
        id={id}
        event={event}
        insights={insights.data ?? null}
        unmarked={unmarked}
        linkMode={linkMode}
        open={sheetsOpen}
        onClose={closeSheet}
        actions={sheetActions}
      />
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["10"],
  },
  column: {
    width: "100%",
    maxWidth: HOST_COLUMN_MAX,
    alignSelf: "center",
    gap: t.space["6"],
  },
  head: {
    gap: t.space["2"],
  },
  whenBlock: {
    gap: t.space["1"],
    marginTop: t.space["1"],
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
  },
  slots: {
    gap: t.space["3"],
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
  },
}))
