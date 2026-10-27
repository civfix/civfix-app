import React, { memo, useCallback, useMemo, useRef, useState } from "react"
import { View } from "react-native"
import type { CleanupDTO, CleanupMemberRole, EventSlotRef, PersonDTO } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import type { IconName } from "../typography"
import { EmptyState, LoadingState, useToast } from "../primitives"
import {
  useCleanup,
  useCleanupAttendees,
  useGroupMembers,
  useReport,
  useReportChatParticipants,
  useLeaveReportChat,
  useToggleMute,
  useSetMemberRole,
  useRemoveMember,
  useBlockUser,
  useAuthState,
} from "../data"
import { useThreadForRoom } from "../data/hooks/chat"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { RosterRow, type RosterRowMenu } from "./RosterRow"
import { ChatInfoActionRow, ChatInfoActions, ChatInfoPeopleHeader } from "./ChatInfoParts"
import { ConfirmSheet } from "../primitives/ConfirmSheet"
import { EventRowView, useEventRole } from "./EventRow"
import { ReportRowView } from "./ReportRow"
import { canLeaveChat, chatMemberCount, isChatInfoRoomKind } from "./chatInfoSurface"
import { chatInfoRosterView } from "./chatInfoVisibility"
import { cleanupHostStanding, hasHostCapability } from "../data/hooks/host"
import {
  settableRolesOtherThan,
  type SettableEventMemberRole,
} from "../data/eventTeamTiers"

type RosterPerson = PersonDTO & { role?: CleanupMemberRole; slot?: EventSlotRef | null }

const rosterItemKey = (item: RosterPerson): string => item.id

const MemberRow = memo(function MemberRow({
  person,
  viewerId,
  viewerManagesTeam,
  viewerManagesEvent,
  onOpenPerson,
  onBlock,
  onSetRole,
  onRemove,
  managePending,
  showSlotChip,
  error,
}: {
  person: RosterPerson
  viewerId: string | null
  viewerManagesTeam: boolean
  viewerManagesEvent: boolean
  onOpenPerson: (navId: string) => void
  onBlock: (personId: string, name: string) => void
  onSetRole: (personId: string, name: string, role: SettableEventMemberRole) => void
  onRemove: (personId: string, name: string) => void
  managePending: boolean
  showSlotChip: boolean
  error: string | null
}) {
  const { t } = useT("event-members")
  const { t: tEnums } = useT("enums")
  const { t: tPerson } = useT("profile-person")

  const canBlock = !person.deleted && !!viewerId && person.id !== viewerId
  const targetRole: CleanupMemberRole | undefined = person.role
  const isSelf = !!viewerId && person.id === viewerId
  const manageable =
    !person.deleted && !isSelf && !!viewerId && targetRole != null && targetRole !== "organizer"
  const canSetRole = manageable && viewerManagesTeam
  const canRemove =
    manageable && (viewerManagesTeam || (viewerManagesEvent && targetRole === "member"))
  const hasKebab = canBlock || canSetRole || canRemove

  const menu: RosterRowMenu | null = hasKebab
    ? {
        a11yLabel: t("row.moreOptionsA11y", { name: person.name }),
        buildItems: (goToConfirm) => [
          ...(canSetRole
            ? settableRolesOtherThan(targetRole).map((role) => ({
                key: `role-${role}`,
                label: t("manage.make_role", { role: tEnums(`cleanupMemberRole.${role}`) }),
                icon: role === "member" ? ("UserMinus" as IconName) : ("UserPlus" as IconName),
                disabled: managePending,
                onPress: () => onSetRole(person.id, person.name, role),
              }))
            : []),
          ...(canRemove
            ? [
                {
                  key: "remove",
                  label: t("manage.remove"),
                  icon: "UserMinus" as const,
                  destructive: true,
                  onPress: () => goToConfirm("confirm-remove"),
                },
              ]
            : []),
          ...(canBlock
            ? [
                {
                  key: "block",
                  label: t("block.action"),
                  icon: "Ban" as const,
                  destructive: true,
                  onPress: () => goToConfirm("confirm-block"),
                },
              ]
            : []),
        ],
        confirms: {
          "confirm-block": {
            title: tPerson("block.title", { name: person.name }),
            body: tPerson("block.body"),
            cancelLabel: t("block.cancel"),
            confirmLabel: tPerson("block.confirm"),
            onConfirm: () => onBlock(person.id, person.name),
          },
          "confirm-remove": {
            title: t("manage.removeTitle", { name: person.name }),
            body: t("manage.removeBody"),
            cancelLabel: t("manage.removeCancel"),
            confirmLabel: t("manage.removeConfirm"),
            onConfirm: () => onRemove(person.id, person.name),
          },
        },
      }
    : null

  const roleWord =
    targetRole === "organizer"
      ? t("role.host")
      : targetRole != null && targetRole !== "member"
        ? tEnums(`cleanupMemberRole.${targetRole}`)
        : null

  const slotTitle = showSlotChip ? person.slot?.title : undefined

  return (
    <RosterRow
      person={person}
      onOpenPerson={onOpenPerson}
      openA11yLabel={t("row.viewProfileA11y", { name: person.name })}
      meta={[roleWord, slotTitle].filter(Boolean).join(", ")}
      menu={menu}
      error={error}
    />
  )
})

export interface MembersBodyProps {
  id: string
  roomKind?: "cleanup" | "dm" | "report" | "group"
  onOpenPerson?: (navId: string) => void
  onOpenReport?: () => void
  onOpenEvent?: () => void
  onLeft?: () => void
}

export function MembersBody({
  id,
  roomKind = "cleanup",
  onOpenPerson: onOpenPersonProp,
  onOpenReport: onOpenReportProp,
  onOpenEvent: onOpenEventProp,
  onLeft: onLeftProp,
}: MembersBodyProps) {
  const styles = useStyles()
  const { FlatList } = useScrollHost()
  const { t } = useT("event-members")
  const toast = useToast()
  const attendeesQuery = useCleanupAttendees(roomKind === "cleanup" ? id : undefined)
  const groupQuery = useGroupMembers(roomKind === "group" ? id : undefined)
  const reportRosterQuery = useReportChatParticipants(roomKind === "report" ? id : undefined)
  const query =
    roomKind === "group" ? groupQuery : roomKind === "report" ? reportRosterQuery : attendeesQuery
  const groupPages = groupQuery.data
  const reportRoster = reportRosterQuery.data
  const attendeeRoster = attendeesQuery.data
  const items: RosterPerson[] = useMemo(
    () =>
      roomKind === "group"
        ? (groupPages?.pages ?? []).flatMap((p) => p.members.map((m) => m.user))
        : roomKind === "report"
          ? (reportRoster?.participants ?? []).map((p) => p.user)
          : attendeeRoster?.attendees ?? [],
    [roomKind, groupPages, reportRoster, attendeeRoster],
  )
  const viewerId = useAuthState().user?.id ?? null
  const blockUser = useBlockUser()

  const cleanupQuery = useCleanup(roomKind === "cleanup" ? id : undefined)
  const viewerStanding = cleanupHostStanding(cleanupQuery.data, viewerId)
  const viewerManagesTeam = hasHostCapability(viewerStanding, "manage_team")
  const viewerManagesEvent = hasHostCapability(viewerStanding, "manage_event")
  const setMemberRole = useSetMemberRole()
  const removeMember = useRemoveMember()
  const managePending = setMemberRole.isPending || removeMember.isPending

  // A chat's people are one flat list: a slot is a fact on the person's line, and the slot-by-slot roster
  // (with its empty slots) lives on the event, where it is planned.
  const data = items

  const onOpenPerson = useCallback(
    (navId: string) => {
      if (onOpenPersonProp) onOpenPersonProp(navId)
      else useNavStore.getState().push({ kind: "person", id: navId })
    },
    [onOpenPersonProp],
  )

  const onOpenReport = useCallback(() => {
    if (onOpenReportProp) onOpenReportProp()
    else useNavStore.getState().push({ kind: "pin", id })
  }, [onOpenReportProp, id])

  const onOpenEvent = useCallback(() => {
    if (onOpenEventProp) onOpenEventProp()
    else useNavStore.getState().push({ kind: "cleanup", id })
  }, [onOpenEventProp, id])

  // A failed act on one person is said on that person's row; a chat-level act (mute) has no row of its own.
  const [rowError, setRowError] = useState<{ personId: string; text: string } | null>(null)
  const onMuteError = useCallback(() => {
    toast.show(t("errors.mute"), { variant: "error" })
  }, [toast, t])

  const isInfoSurface = isChatInfoRoomKind(roomKind)
  const reportQuery = useReport(roomKind === "report" ? id : undefined)
  const report = reportQuery.data
  const cleanup = cleanupQuery.data

  const threadRow = useThreadForRoom(roomKind, id)
  const muted = threadRow?.muted ?? false
  const toggleMute = useToggleMute()
  const { mutate: mutateMute } = toggleMute
  const onToggleMute = useCallback(() => {
    mutateMute({ roomKind, roomId: id, muted: !muted }, { onError: onMuteError })
  }, [mutateMute, roomKind, id, muted, onMuteError])

  const leaveReportChat = useLeaveReportChat()
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [leaveFailed, setLeaveFailed] = useState(false)
  // Claimed synchronously: `isPending` lags a same-frame double activation (double click, key repeat).
  const leavingRef = useRef(false)
  const canLeave = canLeaveChat(roomKind, report?.chatJoined)
  const onConfirmLeave = useCallback(() => {
    if (leavingRef.current) return
    leavingRef.current = true
    leaveReportChat.mutate(id, {
      onSuccess: () => {
        setLeaveOpen(false)
        if (onLeftProp) onLeftProp()
        else useNavStore.getState().back()
      },
      onError: () => {
        setLeaveFailed(true)
      },
      onSettled: () => {
        leavingRef.current = false
      },
    })
  }, [leaveReportChat, id, onLeftProp])

  const memberCount =
    roomKind === "report"
      ? chatMemberCount(reportRosterQuery.data?.total, report?.chatMemberCount)
      : chatMemberCount(cleanup?.going, attendeesQuery.data?.going)

  const roster = chatInfoRosterView({
    roomKind,
    scope: attendeeRoster?.scope,
    going: memberCount,
    shown: items.length,
    participant: cleanup?.joined,
  })

  const onBlock = useCallback(
    (personId: string, name: string) => {
      setRowError(null)
      blockUser.mutate(personId, {
        onError: () => setRowError({ personId, text: t("block.error", { name }) }),
      })
    },
    [blockUser, t],
  )

  const onSetRole = useCallback(
    (personId: string, name: string, role: SettableEventMemberRole) => {
      setRowError(null)
      setMemberRole.mutate(
        { id, userId: personId, role },
        { onError: () => setRowError({ personId, text: t("manage.roleError", { name }) }) },
      )
    },
    [setMemberRole, id, t],
  )

  const onRemove = useCallback(
    (personId: string, name: string) => {
      setRowError(null)
      removeMember.mutate(
        { id, userId: personId },
        { onError: () => setRowError({ personId, text: t("manage.removeError", { name }) }) },
      )
    },
    [removeMember, id, t],
  )

  const renderItem = useCallback(
    ({ item: person }: { item: RosterPerson }) => {
      return (
        <MemberRow
          person={person}
          viewerId={viewerId}
          viewerManagesTeam={viewerManagesTeam}
          viewerManagesEvent={viewerManagesEvent}
          onOpenPerson={onOpenPerson}
          onBlock={onBlock}
          onSetRole={onSetRole}
          onRemove={onRemove}
          managePending={managePending}
          showSlotChip
          error={rowError?.personId === person.id ? rowError.text : null}
        />
      )
    },
    [
      onOpenPerson,
      onBlock,
      onSetRole,
      onRemove,
      viewerId,
      viewerManagesTeam,
      viewerManagesEvent,
      managePending,
      rowError,
    ],
  )

  const entityRow =
    roomKind === "report" && report ? (
      <ReportRowView
        id={report.id}
        category={report.category}
        type={report.type ?? null}
        status={report.status ?? null}
        title={report.title?.trim() || t("hero.report_fallback")}
        thumbUrl={report.media?.[0]?.thumbUrl ?? report.media?.[0]?.url ?? null}
        subtitle={report.addr ?? null}
        divider={false}
        accessibilityLabel={t("cta.view_report_a11y")}
        onPress={onOpenReport}
      />
    ) : roomKind === "cleanup" && cleanup ? (
      <RoomEventCard event={cleanup} accessibilityLabel={t("cta.view_event_a11y")} onPress={onOpenEvent} />
    ) : null

  const peopleTitle =
    roster.access === "followed-only"
      ? t("hero.members_partial", { shown: roster.shown, going: roster.going })
      : roomKind === "cleanup"
        ? t("hero.going", { count: memberCount })
        : t("hero.members", { count: memberCount })

  const infoHeader = isInfoSurface ? (
    <View>
      {entityRow ? <View style={styles.entity}>{entityRow}</View> : null}
      {roster.canMute ? (
        <ChatInfoActions>
          <ChatInfoActionRow
            icon={muted ? "Bell" : "BellOff"}
            label={muted ? t("action.unmute") : t("action.mute")}
            disabled={toggleMute.isPending}
            onPress={onToggleMute}
          />
        </ChatInfoActions>
      ) : null}
      {roster.showRestrictedNotice ? (
        <EmptyState variant="inline" icon={iconMap.Lock} title={t("restricted.title")} body={t("restricted.body")} />
      ) : null}
      <ChatInfoPeopleHeader title={peopleTitle} />
    </View>
  ) : null

  const infoFooter =
    isInfoSurface && canLeave ? (
      <View style={styles.footer}>
        <ChatInfoActions>
          <ChatInfoActionRow icon="LogOut" label={t("action.leave")} destructive onPress={() => setLeaveOpen(true)} />
        </ChatInfoActions>
      </View>
    ) : null

  return (
    <>
    <FlatList
      data={data}
      keyExtractor={rosterItemKey}
      style={styles.list}
      contentContainerStyle={
        data.length === 0 && !isInfoSurface ? styles.listEmpty : styles.listContent
      }
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (roomKind === "group" && groupQuery.hasNextPage && !groupQuery.isFetchingNextPage) {
          void groupQuery.fetchNextPage()
        }
      }}
      renderItem={renderItem}
      ListHeaderComponent={infoHeader}
      ListFooterComponent={infoFooter}
      ListEmptyComponent={
        query.isLoading ? (
          <LoadingState skeleton="person" rows={8} />
        ) : query.isError ? (
          <EmptyState
            kind="error"
            variant="detail"
            icon={iconMap.CloudOff}
            title={t("error.title")}
            body={t("error.body")}
            onRetry={() => void query.refetch()}
          />
        ) : roster.access === "followed-only" ? (
          <EmptyState
            variant="detail"
            icon={iconMap.Lock}
            title={t("restricted.title")}
            body={t("restricted.empty_body")}
          />
        ) : (
          <EmptyState
            variant="detail"
            icon={iconMap.Users}
            title={t("empty.title")}
            body={t("empty.body")}
          />
        )
      }
    />
    <ConfirmSheet
      visible={leaveOpen}
      title={t("leave.title")}
      body={t("leave.confirm")}
      confirmLabel={t("leave.action")}
      cancelLabel={t("leave.cancel")}
      pending={leaveReportChat.isPending}
      error={leaveFailed ? t("errors.leave") : null}
      onCancel={() => {
        setLeaveOpen(false)
        setLeaveFailed(false)
      }}
      onConfirm={onConfirmLeave}
    />
    </>
  )
}

function RoomEventCard({
  event,
  accessibilityLabel,
  onPress,
}: {
  event: CleanupDTO
  accessibilityLabel: string
  onPress: () => void
}) {
  const role = useEventRole(event)
  return (
    <EventRowView
      event={event}
      role={role}
      divider={false}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  list: {
    flex: 1,
  },
  entity: {
    paddingBottom: t.space["2"],
  },
  footer: {
    paddingTop: t.space["6"],
  },
  listContent: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["8"],
  },
  listEmpty: {
    flexGrow: 1,
    paddingHorizontal: t.space["4"],
  },
}))
