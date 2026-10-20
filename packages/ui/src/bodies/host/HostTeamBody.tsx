import React, { memo, useCallback, useMemo, useState } from "react"
import { View, StyleSheet } from "react-native"
import type { EventTeamInviteDTO, EventTeamMemberDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { Text } from "../../typography"
import type { IconName } from "../../typography"
import {
  Button,
  EmptyState,
  LoadingState,
  ModalCardSheet,
  SectionHeader,
  useToast,
} from "../../primitives"
import { joinParts } from "../../primitives/joinParts"
import { useAuthState, useCleanup, useRemoveMember, useSetMemberRole } from "../../data"
import {
  cleanupHostStanding,
  hasHostCapability,
  useHostTeam,
  useRevokeEventTeamInvite,
} from "../../data/hooks/host"
import { useLocale, useT } from "../../i18n"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { RosterRow, type RosterRowMenu } from "../RosterRow"
import { appErrorCode } from "@civfix/contract"
import { type SettableEventMemberRole } from "../../data/eventTeamTiers"
import { HostBodyState } from "./HostBodyState"
import { HostTeamInviteSheet } from "./HostTeamInviteSheet"
import {
  inviteDisplayName,
  inviteQuotaReached,
  orderedTeamInvites,
  orderedTeamMembers,
  teamDateLabel,
  teamManageErrorKey,
  teamMemberActions,
  teamMemberHasActions,
} from "./hostTeamModel"

const TeamMemberRow = memo(function TeamMemberRow({
  member,
  viewerId,
  canManageTeam,
  managePending,
  locale,
  onOpenPerson,
  onSetRole,
  onRemove,
}: {
  member: EventTeamMemberDTO
  viewerId: string | null
  canManageTeam: boolean
  managePending: boolean
  locale: string
  onOpenPerson: (navId: string) => void
  onSetRole: (userId: string, role: SettableEventMemberRole) => void
  onRemove: (member: EventTeamMemberDTO) => void
}) {
  const { t } = useT("host-team")
  const { t: tMembers } = useT("event-members")
  const { t: tEnums } = useT("enums")

  const actions = teamMemberActions({ member, viewerId, canManageTeam })
  const person = member.person

  const menu: RosterRowMenu | null = teamMemberHasActions(actions)
    ? {
        a11yLabel: tMembers("manage.set_role_a11y", { name: person.name }),
        buildItems: () => [
          ...actions.roles.map((role) => ({
            key: `role-${role}`,
            label: tMembers("manage.make_role", { role: tEnums(`cleanupMemberRole.${role}`) }),
            icon: role === "member" ? ("UserMinus" as IconName) : ("UserPlus" as IconName),
            disabled: managePending,
            onPress: () => onSetRole(person.id, role),
          })),
          ...(actions.canRemove
            ? [
                {
                  key: "remove",
                  label: tMembers("manage.remove"),
                  icon: "UserMinus" as const,
                  destructive: true,
                  // Removing asks in the app's confirm sheet (question, consequence, [Cancel] [Remove]),
                  // not in a second popover row.
                  onPress: () => onRemove(member),
                },
              ]
            : []),
        ],
      }
    : null

  const joined = teamDateLabel(member.joinedAt, locale)

  return (
    <RosterRow
      person={person}
      onOpenPerson={onOpenPerson}
      openA11yLabel={tMembers("row.viewProfileA11y", { name: person.name })}
      meta={
        joined
          ? t("members.role_joined", { role: tEnums(`cleanupMemberRole.${member.role}`), when: joined })
          : tEnums(`cleanupMemberRole.${member.role}`)
      }
      menu={menu}
    />
  )
})

function InviteRow({
  invite,
  locale,
  revokePending,
  onRevoke,
}: {
  invite: EventTeamInviteDTO
  locale: string
  revokePending: boolean
  onRevoke: (inviteId: string) => void
}) {
  const styles = useStyles()
  const { t } = useT("host-team")
  const { t: tEnums } = useT("enums")

  const expires = teamDateLabel(invite.expiresAt, locale)
  const pending = invite.status === "pending"
  // The person-row line: what they were invited as, then when the link stops working; a role is a word.
  const meta = joinParts([
    t("invites.as_role", { role: tEnums(`cleanupMemberRole.${invite.role}`) }),
    pending ? (expires ? t("invites.expires", { when: expires }) : null) : t(`invites.status_${invite.status}`),
  ])

  return (
    <View style={styles.inviteRow}>
      <View style={styles.inviteMeta}>
        <Text variant="headline" numberOfLines={1}>
          {inviteDisplayName(invite, t("invites.unknown"))}
        </Text>
        <Text variant="footnote" style={styles.inviteSub} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      {pending ? (
        <Button
          variant="tertiary"
          danger
          size="compact"
          edge="end"
          label={t("invites.revoke")}
          disabled={revokePending}
          onPress={() => onRevoke(invite.id)}
        />
      ) : null}
    </View>
  )
}

export function HostTeamBody({ id }: { id: string }) {
  const styles = useStyles()
  const { t } = useT("host-team")
  const { locale } = useLocale()
  const { ScrollView } = useScrollHost()
  const toast = useToast()

  const cleanup = useCleanup(id)
  const viewerId = useAuthState().user?.id ?? null
  const standing = cleanupHostStanding(cleanup.data, viewerId)
  const canManageTeam = hasHostCapability(standing, "manage_team")

  const team = useHostTeam(id, { enabled: canManageTeam })
  const setMemberRole = useSetMemberRole()
  const removeMember = useRemoveMember()
  const revokeInvite = useRevokeEventTeamInvite(id)
  const managePending = setMemberRole.isPending || removeMember.isPending

  const [inviteOpen, setInviteOpen] = useState(false)
  const [pendingRevoke, setPendingRevoke] = useState<string | null>(null)
  const [pendingRemove, setPendingRemove] = useState<EventTeamMemberDTO | null>(null)

  const members = useMemo(() => orderedTeamMembers(team.data?.members ?? []), [team.data])
  const invites = useMemo(() => orderedTeamInvites(team.data?.invites ?? []), [team.data])
  const quotaReached = inviteQuotaReached(team.data?.invites ?? [])

  const onOpenPerson = useCallback((navId: string) => {
    useNavStore.getState().push({ kind: "person", id: navId })
  }, [])

  const onManageError = useCallback(
    (err: unknown) => {
      toast.show(t(teamManageErrorKey(appErrorCode(err))), { variant: "error" })
    },
    [t, toast],
  )

  const onSetRole = useCallback(
    (userId: string, role: SettableEventMemberRole) => {
      setMemberRole.mutate({ id, userId, role }, { onError: onManageError })
    },
    [id, onManageError, setMemberRole],
  )

  const onConfirmRemove = useCallback(() => {
    if (pendingRemove === null) return
    removeMember.mutate(
      { id, userId: pendingRemove.person.id },
      {
        onSuccess: () => setPendingRemove(null),
        onError: (err) => {
          setPendingRemove(null)
          onManageError(err)
        },
      },
    )
  }, [id, onManageError, pendingRemove, removeMember])

  const onConfirmRevoke = useCallback(() => {
    if (pendingRevoke === null) return
    revokeInvite.mutate(
      { inviteId: pendingRevoke },
      {
        onSuccess: () => setPendingRevoke(null),
        onError: (err) => {
          setPendingRevoke(null)
          onManageError(err)
        },
      },
    )
  }, [onManageError, pendingRevoke, revokeInvite, t, toast])

  if (cleanup.isLoading) {
    return <HostBodyState state="loading" t={t} />
  }

  if (cleanup.isError || !cleanup.data) {
    return <HostBodyState state="error" t={t} onRetry={() => void cleanup.refetch()} />
  }

  if (!canManageTeam) {
    return <HostBodyState state="denied" t={t} eventId={id} />
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text variant="footnote" style={styles.context} numberOfLines={2}>
        {cleanup.data.title}
      </Text>

      <View>
        <SectionHeader
          title={t("members.title_count", { count: members.length })}
          trailing={
            <Button
              label={t("invite.action")}
              variant="secondary"
              size="compact"
              disabled={quotaReached}
              onPress={() => setInviteOpen(true)}
            />
          }
        />
        {quotaReached ? <Text variant="footnote" style={styles.muted}>{t("invite.limit_reached")}</Text> : null}

        {team.isLoading ? (
          <LoadingState skeleton="person" rows={4} />
        ) : team.isError ? (
          <EmptyState
            kind="error"
            variant="inline"
            title={t("state.error_title")}
            body={t("state.error_body")}
            onRetry={() => void team.refetch()}
          />
        ) : (
          members.map((member) => (
            <TeamMemberRow
              key={member.person.id}
              member={member}
              viewerId={viewerId}
              canManageTeam={canManageTeam}
              managePending={managePending}
              locale={locale}
              onOpenPerson={onOpenPerson}
              onSetRole={onSetRole}
              onRemove={setPendingRemove}
            />
          ))
        )}
        {!team.isLoading && !team.isError && members.length <= 1 ? (
          <Text variant="footnote" style={styles.hint}>{t("members.empty_body")}</Text>
        ) : null}
      </View>

      {invites.length > 0 ? (
        <View>
          <SectionHeader title={t("invites.title_count", { count: invites.length })} />
          {invites.map((invite) => (
            <InviteRow
              key={invite.id}
              invite={invite}
              locale={locale}
              revokePending={revokeInvite.isPending && pendingRevoke === invite.id}
              onRevoke={setPendingRevoke}
            />
          ))}
        </View>
      ) : null}

      <HostTeamInviteSheet
        visible={inviteOpen}
        cleanupId={id}
        onClose={() => setInviteOpen(false)}
      />

      <ModalCardSheet
        visible={pendingRevoke !== null}
        onClose={() => setPendingRevoke(null)}
        onCommit={onConfirmRevoke}
        title={t("invites.revoke_title")}
        dismissLabel={t("common:dismiss")}
        backdropDismissDisabled={revokeInvite.isPending}
        actions={
          <>
            <Button
              variant="secondary"
              label={t("common:cancel")}
              disabled={revokeInvite.isPending}
              onPress={() => setPendingRevoke(null)}
            />
            <Button
              label={t("invites.revoke_confirm")}
              variant="destructive"
              onPress={onConfirmRevoke}
              loading={revokeInvite.isPending}
              disabled={revokeInvite.isPending}
            />
          </>
        }
      >
        <Text variant="footnote" style={styles.muted}>{t("invites.revoke_body")}</Text>
      </ModalCardSheet>

      <ModalCardSheet
        visible={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        onCommit={onConfirmRemove}
        title={t("members.remove_title", { name: pendingRemove?.person.name ?? "" })}
        dismissLabel={t("common:dismiss")}
        backdropDismissDisabled={removeMember.isPending}
        actions={
          <>
            <Button
              variant="secondary"
              label={t("common:cancel")}
              disabled={removeMember.isPending}
              onPress={() => setPendingRemove(null)}
            />
            <Button
              label={t("members.remove_confirm")}
              variant="destructive"
              onPress={onConfirmRemove}
              loading={removeMember.isPending}
              disabled={removeMember.isPending}
            />
          </>
        }
      >
        <Text variant="footnote" style={styles.muted}>{t("members.remove_body")}</Text>
      </ModalCardSheet>
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["10"],
    gap: t.space["6"],
  },
  context: {
    color: t.colors.text2,
  },
  muted: {
    color: t.colors.text2,
  },
  hint: {
    color: t.colors.text2,
    marginTop: t.space["3"],
  },
  inviteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 64,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  inviteMeta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  inviteSub: {
    color: t.colors.text2,
  },
}))
