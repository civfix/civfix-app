import React, { useCallback, useEffect, useMemo, useState } from "react"
import { View, Image } from "react-native"
import type { CleanupDTO } from "@civfix/contract"
import { ErrorCode, appErrorCode, isVerifiedEventAddress } from "@civfix/contract"
import { eventWhenLabel } from "@civfix/contract/datetime"
import { deriveCleanupStatus, nextEventBoundaryMs } from "@civfix/contract/host"
import { radius, headingLevel, makeThemedStyles, useTheme } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import {
  Button,
  EmptyState,
  FacePile,
  FollowButton,
  IconButton,
  PersonRow,
  PopoverMenu,
  SectionHeader,
  SkeletonBlock,
  SkeletonGroup,
  SkeletonList,
  SkeletonText,
  ReportContentSheet,
  shareLink,
  usePopoverAnchor,
  useToast,
  type AnchorRect,
  type PopoverMenuItem,
} from "../primitives"
import { DonateBlock } from "../primitives/DonateBlock"
import { GuestRsvpSheet } from "./host/registration/GuestRsvpSheet"
import {
  useCleanup,
  useCleanupAttendees,
  useJoinCleanup,
  useAuthState,
  useRequireAuth,
  useGetTurnstileToken,
  useEventBoundaryRefresh,
  useNow,
  NOW_TICK_MS,
  useProfile,
} from "../data"
import {
  cleanupHostStanding,
  hasHostCapability,
  managesEvent,
  useCancelEventRegistration,
  useEventQuestions,
} from "../data/hooks/host"
import { donationLinkFor } from "./donationLink"
import { useNavStore } from "../nav"
import { useHaptics } from "../capabilities"
import { useLocale, useRelativeTime, useT, useViewerTimeZone } from "../i18n"
import { usePageIsActive } from "../shell/pageActive"
import { useScrollHost } from "../shell/ScrollHost"
import { useMapFocus } from "../map"
import { AddressRow } from "./AddressRow"
import { EventHoursBlock } from "./EventHoursBlock"
import { EventSlotsBlock } from "./EventSlotsBlock"
import { openHostDashboard } from "./hostDashboardTarget"
import { EventAnnouncementsBlock } from "./host/EventAnnouncementsBlock"
import { RegistrationBlock } from "./host/registration/RegistrationBlock"
import { ReportRowView } from "./ReportRow"
import { eventDistanceLabel } from "./eventDistance"
import { hasEventEnded } from "./eventLifecycle"
import { generalSlotBoard } from "./eventSlotsModel"
import { FACE_CAP } from "./slotPeopleVisibility"
import { useContentReportSheet } from "./useContentReportSheet"
import { eventStatusLine, type EventStatusLine } from "./eventDetailModel"
import { buildComposerEventRef } from "./postComposerModel"
import { usePostComposerStore } from "./postComposerStore"
import { LeaveEventSheet, type LeaveEventKind } from "./LeaveEventSheet"

const HERO_COVER_RATIO = 16 / 9

function EventHero({ cleanup }: { cleanup: CleanupDTO }) {
  const styles = useStyles()
  const cover = cleanup.coverUrl?.trim()
  if (!cover) return null
  return (
    <View
      style={[styles.hero, styles.heroCover]}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={{ uri: cover }} style={styles.heroImage} resizeMode="cover" accessibilityIgnoresInvertColors />
    </View>
  )
}

/** The map follows the page: while this detail is the active page it focuses the event's pin. */
function useEventMapFocus(cleanup: CleanupDTO) {
  const isActive = usePageIsActive()
  useEffect(() => {
    if (!isActive) return
    const hasCoords = cleanup.lat != null && cleanup.lng != null
    if (!hasCoords) {
      useMapFocus.getState().clear()
      return
    }
    useMapFocus.getState().setEvent({
      id: cleanup.id,
      lat: cleanup.lat as number,
      lng: cleanup.lng as number,
      eventKind: cleanup.eventKind,
    })
    useNavStore.getState().setSnap(1)
    return () => useMapFocus.getState().clearFor(cleanup.id)
  }, [isActive, cleanup.id, cleanup.lat, cleanup.lng, cleanup.eventKind])
}

function useEventReportSheet(cleanupId: string, next: string) {
  const { t } = useT("event-detail")
  const requireAuth = useRequireAuth()
  const sheet = useContentReportSheet({ submittedToast: t("report_sheet.success_toast") })
  const { open } = sheet
  const onReport = useCallback(() => {
    requireAuth(
      () => open({ subjectType: "event", subjectId: cleanupId, label: t("report_sheet.subject") }),
      { next },
    )
  }, [requireAuth, open, cleanupId, t, next])
  return { ...sheet, onReport }
}

function StatusLine({ status }: { status: EventStatusLine }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-detail")
  const color =
    status.tone === "cancelled" ? th.colors.danger : status.tone === "ended" ? th.colors.text2 : th.colors.success
  return (
    <View style={styles.statusRow}>
      {status.going ? <Icon icon={iconMap.Check} size="sm" color={color} /> : null}
      <Text variant="footnote" numeric style={styles.statusText}>
        <Text variant="footnoteStrong" color={color}>
          {t(status.key, status.vars)}
        </Text>
        {status.detail ? (
          <Text variant="footnote" color={th.colors.text2}>
            {` · ${t(status.detail.key, status.detail.vars)}`}
          </Text>
        ) : null}
      </Text>
    </View>
  )
}

function EventTitleBlock({
  cleanup,
  status,
  menuItems,
}: {
  cleanup: CleanupDTO
  status: EventStatusLine | null
  menuItems: PopoverMenuItem[]
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-detail")
  const { locale } = useLocale()
  const { weekdays } = useRelativeTime()
  const viewerTimeZone = useViewerTimeZone()
  const where = cleanup.address?.trim()
  const hasPoint = cleanup.lat != null && cleanup.lng != null
  const dist = eventDistanceLabel(cleanup.dist, locale)
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuRect, setMenuRect] = useState<AnchorRect | null>(null)
  const { ref: menuAnchorRef, measure } = usePopoverAnchor(setMenuRect)
  const openMenu = useCallback(() => {
    measure()
    setMenuOpen(true)
  }, [measure])

  return (
    <View style={styles.head}>
      <View style={styles.titleRow}>
        <Text variant="title2" style={styles.title} accessibilityRole="header" {...headingLevel(2)}>
          {cleanup.title}
        </Text>
        <View>
          <IconButton
            ref={menuAnchorRef}
            icon={iconMap.Ellipsis}
            accessibilityLabel={t("actions.options_a11y")}
            expanded={menuOpen}
            onPress={openMenu}
            color={th.colors.text2}
            style={styles.titleMenu}
          />
          <PopoverMenu
            visible={menuOpen}
            anchorRect={menuRect}
            onClose={() => setMenuOpen(false)}
            items={menuItems}
          />
        </View>
      </View>
      {status ? <StatusLine status={status} /> : null}
      <Text variant="headline" numeric style={styles.when}>
        {eventWhenLabel(cleanup, { locale, weekdays, viewerTimeZone })}
      </Text>
      <AddressRow
        address={where ?? null}
        point={hasPoint ? { lat: cleanup.lat as number, lng: cleanup.lng as number } : null}
        focusTarget={{ kind: "cleanup", id: cleanup.id, eventKind: cleanup.eventKind }}
        verified={isVerifiedEventAddress(cleanup.addressSource, cleanup.address)}
        fallbackLabel={cleanup.type === "route" ? t("where.route") : t("where.meeting_point")}
        title={cleanup.title}
        numberOfLines={0}
        trailing={
          dist ? (
            <Text variant="footnote" numeric style={styles.metaDist} numberOfLines={1}>
              {t("where.distance_away", { dist })}
            </Text>
          ) : null
        }
      />
    </View>
  )
}

/**
 * Who is going, for every viewer: up to three faces the viewer may see and the event's own count. It is the
 * social proof a neighbour decides on, so it sits with the facts, not inside the slot board.
 */
function EventGoingLine({ cleanup }: { cleanup: CleanupDTO }) {
  const styles = useStyles()
  const { t } = useT("event-detail")
  const attendees = useCleanupAttendees(cleanup.id)
  const people = (attendees.data?.attendees ?? []).slice(0, FACE_CAP)
  return (
    <View style={styles.goingLine}>
      <FacePile
        people={people}
        label={cleanup.going > 0 ? t("going_line", { count: cleanup.going }) : t("going_line_none")}
      />
    </View>
  )
}

function EventAboutSection({ cleanup, showBring }: { cleanup: CleanupDTO; showBring: boolean }) {
  const styles = useStyles()
  const { t } = useT("event-detail")
  const bring = showBring ? cleanup.bring : []
  if (!cleanup.description && bring.length === 0) return null
  return (
    <View style={styles.section}>
      <SectionHeader title={t("about.heading")} />
      {cleanup.description ? (
        <Text variant="body" style={styles.description}>
          {cleanup.description}
        </Text>
      ) : null}
      {bring.length > 0 ? (
        <View style={styles.bring}>
          <Text variant="footnoteStrong" style={styles.bringHeading} accessibilityRole="header" {...headingLevel(3)}>
            {t("bring.heading")}
          </Text>
          {bring.map((item, i) => (
            <View key={`${item}-${i}`} style={styles.bringRow}>
              <Text variant="body" style={styles.bringBullet} aria-hidden>
                •
              </Text>
              <Text variant="body" style={styles.bringItem}>
                {item}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}

function EventReportsSection({ reports }: { reports: CleanupDTO["linkedReports"] }) {
  const styles = useStyles()
  const { t } = useT("event-detail")
  return (
    <View style={styles.section}>
      <SectionHeader title={t("linked_reports.heading", { count: reports.length })} />
      {reports.map((report, index) => (
        <ReportRowView
          key={report.id}
          id={report.id}
          category={report.category}
          type={report.type ?? null}
          status={report.status}
          title={report.title}
          lat={report.lat}
          lng={report.lng}
          thumbUrl={report.thumbUrl ?? null}
          subtitle={report.addr ?? null}
          divider={index < reports.length - 1}
        />
      ))}
    </View>
  )
}

function EventHostSection({ cleanup, isOrganizer, next }: { cleanup: CleanupDTO; isOrganizer: boolean; next: string }) {
  const styles = useStyles()
  const { t } = useT("event-detail")
  const organizerProfile = useProfile(isOrganizer ? undefined : cleanup.organizer.id)
  const organizer = cleanup.organizer
  const onOpenOrganizer = useCallback(() => {
    useNavStore.getState().push({ kind: "person", id: organizer.handle ?? organizer.id })
  }, [organizer.handle, organizer.id])

  return (
    <View style={styles.section}>
      <SectionHeader title={t("host.heading")} />
      <PersonRow
        person={{
          id: organizer.id,
          name: organizer.name,
          handle: organizer.handle ?? null,
          avatarUrl: organizer.avatarUrl ?? null,
          avatar: organizer.avatar ?? null,
          organization: cleanup.organization ?? organizer.organization ?? null,
        }}
        nameLabel={isOrganizer ? t("going.you") : undefined}
        meta={cleanup.organization?.name ?? null}
        divider={false}
        onPress={onOpenOrganizer}
        trailing={
          isOrganizer ? null : (
            <FollowButton
              personId={organizer.id}
              isFollowing={organizerProfile.data?.profile.isFollowing ?? false}
              nextPath={next}
              size="sm"
            />
          )
        }
      />
    </View>
  )
}

function EventDetailContent({ cleanup }: { cleanup: CleanupDTO }) {
  const styles = useStyles()
  const { t } = useT("event-detail")
  const { ScrollView } = useScrollHost()
  const requireAuth = useRequireAuth()
  const { user } = useAuthState()
  const getTurnstileToken = useGetTurnstileToken()
  const haptics = useHaptics()
  const toast = useToast()
  const join = useJoinCleanup(cleanup.id)
  const cancelRegistration = useCancelEventRegistration(cleanup.id)

  const going = cleanup.joined
  const capabilityCleanup = cleanupHostStanding(cleanup, user?.id ?? null)
  const myRole = capabilityCleanup?.myRole ?? null
  const isOrganizer = myRole === "organizer"
  const isCohost = myRole === "cohost"
  const canCheckIn = hasHostCapability(capabilityCleanup, "check_in")
  const canViewRoster = hasHostCapability(capabilityCleanup, "view_roster")
  const actsAsHost = managesEvent(capabilityCleanup)
  const hasTicketTypes = cleanup.ticketTypes.length > 0
  const boundaryAt = nextEventBoundaryMs(cleanup, Date.now())
  const now = useNow(boundaryAt === null ? 0 : NOW_TICK_MS, { boundaryAt })
  useEventBoundaryRefresh(cleanup, now, cleanup.id)
  const lifecycle = deriveCleanupStatus(cleanup, now)
  const isCancelled = lifecycle === "cancelled"
  const isDone = lifecycle === "done"
  const isEnded = hasEventEnded(cleanup, now)
  const isLive = !isCancelled && !isDone
  const isUpcoming = isLive && !isEnded
  const isUnderway = isUpcoming && Date.parse(cleanup.scheduledAt) <= now
  const donation = useMemo(() => donationLinkFor(cleanup), [cleanup])
  const registration = cleanup.myRegistration
  const isRegistered = registration?.status === "registered"
  // Every member holds a registration row (the backend creates one per sign-up), but only a ticketed event
  // speaks of spots and a waitlist; a member of a slot event leaves through the membership instead.
  const ticketed = hasTicketTypes && isRegistered
  const waitlistPosition = isRegistered ? (registration?.waitlistPosition ?? null) : null
  const holdsSeat = isRegistered && waitlistPosition === null
  const heldSlot = cleanup.slots.find((slot) => slot.mine === true) ?? null
  const next = `/cleanups/${cleanup.id}`

  useEventMapFocus(cleanup)

  // A guest who signs up here has no account to reload the event from, so the page remembers them until
  // it is left: the status says they are going and the guest link goes away.
  const [guestName, setGuestName] = useState<string | null>(null)
  const memberStatus = eventStatusLine({
    isCancelled,
    isDone: isDone || (isEnded && !isCancelled),
    isUnderway,
    isOrganizer,
    isCohost,
    going,
    slotTitle: heldSlot?.title ?? null,
    hasSlots: cleanup.slots.length > 0,
    registration: ticketed
      ? { seats: registration?.seatCount ?? 1, waitlistPosition, type: registration?.ticketTypeName ?? null }
      : null,
  })
  const status =
    guestName && !going
      ? { key: "status.going", tone: "live" as const, going: true, detail: { key: "status.as_guest", vars: { name: guestName } } }
      : memberStatus

  const onOpenMyTicket = useCallback(() => {
    useNavStore.getState().push({ kind: "my-ticket", id: cleanup.id, title: cleanup.title })
  }, [cleanup.id, cleanup.title])
  const onOpenChat = useCallback(() => {
    requireAuth(
      () => useNavStore.getState().push({ kind: "thread", id: cleanup.id, roomKind: "cleanup", title: cleanup.title }),
      { next },
    )
  }, [cleanup.id, cleanup.title, requireAuth, next])
  const onOpenHostDashboard = useCallback(() => openHostDashboard({ eventId: cleanup.id }), [cleanup.id])
  const onOpenCheckin = useCallback(() => {
    useNavStore.getState().push({ kind: "host-checkin", id: cleanup.id, title: cleanup.title })
  }, [cleanup.id, cleanup.title])
  const onViewAllMembers = useCallback(() => {
    useNavStore.getState().push({ kind: "members", id: cleanup.id, roomKind: "cleanup" })
  }, [cleanup.id])

  const report = useEventReportSheet(cleanup.id, next)

  const [guestRsvping, setGuestRsvping] = useState(false)
  const guestQuestions = useEventQuestions(cleanup.id, { enabled: guestRsvping && hasTicketTypes })
  const closeGuestRsvp = useCallback(() => setGuestRsvping(false), [])
  const openGuestRsvp = useCallback(() => setGuestRsvping(true), [])
  const onSignedOutRsvp = getTurnstileToken && !guestName ? openGuestRsvp : undefined

  const [leaving, setLeaving] = useState(false)
  const [leaveError, setLeaveError] = useState<string | null>(null)
  const leaveKind: LeaveEventKind = ticketed
    ? waitlistPosition !== null
      ? "waitlist"
      : "registration"
    : "member"
  const leavePending = join.isPending || cancelRegistration.isPending
  const { mutate: mutateJoin } = join
  const { mutate: mutateCancel } = cancelRegistration
  const confirmLeave = useCallback(() => {
    haptics.impactLight()
    setLeaveError(null)
    const done = {
      onSuccess: () => {
        setLeaving(false)
        toast.show(t("leave.toast"), { variant: "success" })
      },
      onError: () => setLeaveError(t("leave.error")),
    }
    if (ticketed && registration) mutateCancel({ registrationId: registration.id }, done)
    else mutateJoin(true, done)
  }, [haptics, ticketed, mutateCancel, mutateJoin, registration, t, toast])

  const onShare = useCallback(() => {
    void shareLink({ title: cleanup.title, path: `/cleanups/${cleanup.referenceCode ?? cleanup.id}` }).then((result) => {
      if (result === "copied") toast.show(t("common-share:button.copied"), { variant: "success" })
    })
  }, [cleanup.id, cleanup.referenceCode, cleanup.title, t, toast])
  const onRepost = useCallback(() => {
    requireAuth(
      () => {
        usePostComposerStore.getState().setAttachedEvent(buildComposerEventRef(cleanup, new Date().toISOString()))
        useNavStore.getState().push({ kind: "composer" })
      },
      { next },
    )
  }, [cleanup, next, requireAuth])

  const canLeave =
    !actsAsHost && isUpcoming && (ticketed ? registration?.canCancel !== false : going)
  const menuItems: PopoverMenuItem[] = [
    ...(isCancelled ? [] : [{ key: "repost", label: t("actions.repost"), icon: "Repeat2" as const, onPress: onRepost }]),
    ...(actsAsHost ? [] : [{ key: "flag", label: t("actions.report"), icon: "Flag" as const, onPress: report.onReport }]),
    ...(canLeave
      ? [
          {
            key: "leave",
            label: leaveKind === "waitlist" ? t("leave.confirm_waitlist") : t("actions.leave"),
            icon: "LogOut" as const,
            destructive: true,
            onPress: () => {
              setLeaveError(null)
              setLeaving(true)
            },
          },
        ]
      : []),
  ]

  const needsGeneralBoard = cleanup.slots.length === 0 && isUpcoming && !actsAsHost && !hasTicketTypes
  const generalTitle = t("event-slots:editor.suggest_general")
  const generalBoard = useMemo(
    () => (needsGeneralBoard ? generalSlotBoard({ title: generalTitle, joined: going, going: cleanup.going }) : null),
    [generalTitle, going, cleanup.going, needsGeneralBoard],
  )
  // A closed board is only worth showing when it records who did what: a cancelled event's, or a past
  // one nobody claimed a slot on, says "0 signed up" next to people who were in fact credited.
  const boardClosed = isDone || isCancelled || isEnded
  const anyClaimed = cleanup.slots.some((slot) => slot.claimed > 0)
  const boardSlots =
    isCancelled || (boardClosed && !anyClaimed) ? null : cleanup.slots.length > 0 ? cleanup.slots : generalBoard
  const showRegistration = isLive && !actsAsHost && hasTicketTypes && isUpcoming && !isRegistered

  const showTicket = going && holdsSeat && isLive && (!hasTicketTypes || actsAsHost || isRegistered)
  const showChat = !isCancelled && (going || actsAsHost)
  const showCheckin = !actsAsHost && (canCheckIn || canViewRoster) && (isLive || canViewRoster)
  const showShare = !isCancelled
  const showLinkedReports = cleanup.eventKind === "cleanup" && cleanup.linkedReports.length > 0

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <EventHero cleanup={cleanup} />

      <EventTitleBlock cleanup={cleanup} status={status} menuItems={menuItems} />

      {isCancelled ? null : <EventGoingLine cleanup={cleanup} />}

      {showShare || showChat || showTicket || actsAsHost || showCheckin ? (
        <View style={styles.actions}>
          {actsAsHost ? (
            <Button
              variant="secondary"
              size="compact"
              icon={iconMap.ClipboardList}
              label={t("host.dashboard")}
              accessibilityLabel={t("host.dashboard_a11y")}
              onPress={onOpenHostDashboard}
            />
          ) : null}
          {showTicket ? (
            <Button
              variant="secondary"
              size="compact"
              icon={iconMap.QrCode}
              label={t("host-ticket:mine.view_ticket")}
              onPress={onOpenMyTicket}
            />
          ) : null}
          {showChat ? (
            <Button
              variant="secondary"
              size="compact"
              icon={iconMap.MessageCircle}
              label={t("actions.message_crew")}
              accessibilityLabel={t("actions.message_crew_a11y")}
              onPress={onOpenChat}
            />
          ) : null}
          {showCheckin ? (
            <Button
              variant="secondary"
              size="compact"
              label={isLive && canCheckIn ? t("host.check_in") : t("host.view_roster")}
              accessibilityLabel={isLive && canCheckIn ? t("host.check_in_a11y") : t("host.view_roster_a11y")}
              onPress={onOpenCheckin}
            />
          ) : null}
          {showShare ? (
            <Button
              variant="secondary"
              size="compact"
              icon={iconMap.Share}
              label={t("actions.share")}
              accessibilityLabel={t("actions.share_a11y")}
              onPress={onShare}
            />
          ) : null}
        </View>
      ) : null}

      {isDone ? (
        <EventHoursBlock cleanupId={cleanup.id} cleanup={cleanup} actsAsHost={actsAsHost} joined={going} />
      ) : null}

      {showRegistration ? (
        <View style={styles.section}>
          <RegistrationBlock cleanup={cleanup} onGuestRegister={onSignedOutRsvp} />
        </View>
      ) : null}

      {boardSlots ? (
        <View style={styles.section}>
          <EventSlotsBlock
            key={cleanup.id}
            cleanupId={cleanup.id}
            slots={boardSlots}
            joined={going}
            readonly={boardClosed}
            cancelled={isCancelled}
            timeZone={cleanup.timezone ?? undefined}
            mode={generalBoard ? "general" : hasTicketTypes ? "registration" : "claim"}
            viewer={{ actsAsHost, registered: holdsSeat }}
            onViewAll={onViewAllMembers}
            onGuestRsvp={onSignedOutRsvp}
          />
        </View>
      ) : isUpcoming && !actsAsHost && !hasTicketTypes && !generalBoard ? (
        <View style={styles.section}>
          <Text variant="footnote" style={styles.muted}>{t("event-slots:block.none_yet")}</Text>
        </View>
      ) : null}

      <EventAnnouncementsBlock cleanupId={cleanup.id} />

      <EventAboutSection cleanup={cleanup} showBring={!isCancelled} />

      {showLinkedReports ? <EventReportsSection reports={cleanup.linkedReports} /> : null}

      <EventHostSection cleanup={cleanup} isOrganizer={isOrganizer} next={next} />

      {donation ? (
        <View style={styles.section}>
          <DonateBlock url={donation.url} ownerName={donation.ownerName} />
        </View>
      ) : null}

      {cleanup.referenceCode ? (
        <Text variant="footnote" selectable style={styles.code}>
          {t("code_line", { code: cleanup.referenceCode })}
        </Text>
      ) : null}

      <ReportContentSheet
        visible={report.target !== null}
        subjectLabel={t("report_sheet.subject")}
        pending={report.pending}
        error={report.failed ? t("report_sheet.submit_error") : null}
        onSubmit={report.submit}
        onClose={report.close}
      />

      <LeaveEventSheet
        visible={leaving}
        kind={leaveKind}
        slotTitle={heldSlot?.title ?? null}
        spots={registration?.seatCount ?? 1}
        pending={leavePending}
        error={leaveError}
        onConfirm={confirmLeave}
        onClose={() => setLeaving(false)}
      />

      <GuestRsvpSheet
        visible={guestRsvping}
        cleanupId={cleanup.id}
        nextPath={next}
        onClose={closeGuestRsvp}
        ticketTypes={cleanup.ticketTypes}
        questions={guestQuestions.data}
        hasSlots={cleanup.slots.length > 0}
        onSignedUp={setGuestName}
      />
    </ScrollView>
  )
}

function EventDetailSkeleton() {
  const styles = useStyles()
  const { ScrollView } = useScrollHost()
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <SkeletonBlock width="100%" height={180} radius={radius.lg} style={styles.skeletonHero} />
      <SkeletonGroup style={styles.head}>
        <SkeletonText width="76%" height={20} />
        <SkeletonText width="54%" height={12} />
        <SkeletonText width="68%" height={12} />
      </SkeletonGroup>
      <SkeletonGroup style={styles.section}>
        <SkeletonText width="28%" height={12} />
        <SkeletonList rows={3} kind="settings" />
      </SkeletonGroup>
    </ScrollView>
  )
}

export function EventDetailBody({ id }: { id: string }) {
  const styles = useStyles()
  const { t } = useT("event-detail")
  const query = useCleanup(id)

  if (query.isLoading) return <EventDetailSkeleton />
  if (query.isError || !query.data) {
    const gone = appErrorCode(query.error) === ErrorCode.NOT_FOUND
    return (
      <View style={styles.stateFill}>
        {gone ? (
          <EmptyState
            variant="detail"
            icon={iconMap.Calendar}
            title={t("state.unavailable_title")}
            body={t("state.unavailable_body")}
            cta={{ label: t("state.unavailable_cta"), onPress: () => useNavStore.getState().push({ kind: "cleanups" }) }}
          />
        ) : (
          <EmptyState
            kind="error"
            variant="detail"
            icon={iconMap.Calendar}
            title={t("state.error_title")}
            body={t("state.error_body")}
            onRetry={() => void query.refetch()}
          />
        )}
      </View>
    )
  }

  return <EventDetailContent cleanup={query.data} />
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["10"],
  },
  stateFill: {
    flex: 1,
  },
  skeletonHero: {
    marginTop: t.space["1"],
  },

  hero: {
    marginTop: t.space["1"],
    borderRadius: t.radius.lg,
    overflow: "hidden",
  },
  heroCover: {
    aspectRatio: HERO_COVER_RATIO,
    backgroundColor: t.colors.fill,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },

  head: {
    marginTop: t.space["4"],
    gap: t.space["1"],
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["2"],
  },
  title: {
    flex: 1,
    minWidth: 0,
    color: t.colors.text,
  },
  titleMenu: {
    marginTop: -t.space["2"],
    marginRight: -t.space["2"],
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  statusText: {
    flexShrink: 1,
  },
  when: {
    marginTop: t.space["2"],
    color: t.colors.text,
  },
  metaDist: {
    flexShrink: 0,
    color: t.colors.text2,
  },

  goingLine: {
    marginTop: t.space["3"],
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
    marginTop: t.space["4"],
  },

  section: {
    marginTop: t.space["6"],
  },
  muted: {
    color: t.colors.text2,
  },
  description: {
    color: t.colors.text,
  },
  bring: {
    marginTop: t.space["4"],
    gap: t.space["1"],
  },
  bringHeading: {
    color: t.colors.text2,
  },
  bringRow: {
    flexDirection: "row",
    gap: t.space["2"],
  },
  bringBullet: {
    color: t.colors.text2,
  },
  bringItem: {
    flex: 1,
    color: t.colors.text,
  },
  code: {
    marginTop: t.space["8"],
    color: t.colors.text2,
  },
}))


