import React, { memo, useCallback, useMemo, useState } from "react"
import { View, StyleSheet } from "react-native"
import type { EventTeamInviteDTO, EventTeamMemberDTO } from "@civfix/contract"
import { makeThemedStyles, headingLevel } from "../../theme"
import { Text, iconMap } from "../../typography"
import type { IconName } from "../../typography"
import {
  LoadingState,
  ModalCardSheet,
  Button,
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
import { RoleChip } from "../RoleChip"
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
  onRemove: (userId: string) => void
}) {
  const styles = useStyles()
  const { t } = useT("host-team")
  const { t: tMembers } = useT("event-members")
  const { t: tEnums } = useT("enums")

  const actions = teamMemberActions({ member, viewerId, canManageTeam })
  const person = member.person

  const menu: RosterRowMenu | null = teamMemberHasActions(actions)
    ? {
        a11yLabel: tMembers("manage.set_role_a11y", { name: person.name }),
        buildItems: (goToConfirm) => [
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
                  onPress: () => goToConfirm("confirm-remove"),
                },
              ]
            : []),
        ],
        confirmSteps: {
          "confirm-remove": [
            { key: "cancel", label: tMembers("manage.removeCancel"), onPress: () => {} },
            {
              key: "confirm-remove",
              label: tMembers("manage.removeConfirm"),
              icon: "UserMinus",
              destructive: true,
              disabled: managePending,
              onPress: () => onRemove(person.id),
            },
          ],
        },
      }
    : null

  const joined = teamDateLabel(member.joinedAt, locale)

  return (
    <RosterRow
      person={person}
      onOpenPerson={onOpenPerson}
      openA11yLabel={tMembers("row.viewProfileA11y", { name: person.name })}
      nameSuffix={
        <RoleChip tone={member.role === "organizer" ? "lead" : "neutral"}
          label={tEnums(`cleanupMemberRole.${member.role}`)}
        />
      }
      trailing={
        joined ? (
          <Text variant="caption" style={styles.joined} numberOfLines={1}>
            {t("members.joined", { when: joined })}
          </Text>
        ) : null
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

  const sent = teamDateLabel(invite.createdAt, locale)
  const expires = teamDateLabel(invite.expiresAt, locale)
  const sub = joinParts([
    sent ? t("invites.sent", { when: sent }) : null,
    expires ? t("invites.expires", { when: expires }) : null,
  ])

  return (
    <View style={styles.inviteRow}>
      <View style={styles.inviteMeta}>
        <View style={styles.inviteNameLine}>
          <Text variant="headline" style={styles.inviteName} numberOfLines={1}>
            {inviteDisplayName(invite, t("invites.unknown"))}
          </Text>
          <RoleChip label={tEnums(`cleanupMemberRole.${invite.role}`)} />
        </View>
        {sub ? (
          <Text variant="caption" style={styles.inviteSub} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
      {invite.status === "pending" ? (
        <Button variant="secondary"
          label={t("invites.revoke")}
          size="compact"
          disabled={revokePending}
          onPress={() => onRevoke(invite.id)}
        />
      ) : (
        <Text variant="captionStrong" style={styles.inviteStatus}>{t(`invites.status_${invite.status}`)}</Text>
      )}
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

  const onRemove = useCallback(
    (userId: string) => {
      removeMember.mutate({ id, userId }, { onError: onManageError })
    },
    [id, onManageError, removeMember],
  )

  const onConfirmRevoke = useCallback(() => {
    if (pendingRevoke === null) return
    revokeInvite.mutate(
      { inviteId: pendingRevoke },
      {
        onSuccess: () => {
          setPendingRevoke(null)
          toast.show(t("invite.revoked"), { variant: "success" })
        },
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
    return <HostBodyState state="error" t={t} />
  }

  if (!canManageTeam) {
    return <HostBodyState state="denied" t={t} />
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text variant="title2" style={styles.title} numberOfLines={2}>
        {cleanup.data.title}
      </Text>

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text variant="captionStrong" style={styles.sectionTitle} accessibilityRole="header" {...headingLevel(2)}>
            {t("members.title")}
          </Text>
          <Button
            label={t("invite.action")}
            icon={iconMap.UserPlus}
            variant="secondary"
            disabled={quotaReached}
            onPress={() => setInviteOpen(true)}
          />
        </View>
        {quotaReached ? <Text variant="footnote" style={styles.muted}>{t("invite.limit_reached")}</Text> : null}

        {team.isLoading ? (
          <LoadingState skeleton="person" rows={4} />
        ) : team.isError ? (
          <Text variant="footnote" style={styles.muted} accessibilityRole="alert">
            {t("state.error_body")}
          </Text>
        ) : members.length === 0 ? (
          <Text variant="footnote" style={styles.muted}>{t("members.empty_body")}</Text>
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
              onRemove={onRemove}
            />
          ))
        )}
      </View>

      {invites.length > 0 ? (
        <View style={styles.section}>
          <Text variant="captionStrong" style={styles.sectionTitle} accessibilityRole="header" {...headingLevel(2)}>
            {t("invites.title")}
          </Text>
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
            <Button variant="secondary"
              label={t("common:cancel")}
              size="compact"
              disabled={revokeInvite.isPending}
              onPress={() => setPendingRevoke(null)}
            />
            <Button
              label={t("invites.revoke")}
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
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
    gap: t.space["4"],
  },
  title: {
    color: t.colors.text,
  },
  muted: {
    color: t.colors.text3,
  },
  section: {
    gap: t.space["2"],
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: t.space["3"],
  },
  sectionTitle: {
    color: t.colors.text3,
  },
  inviteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["3"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  inviteMeta: {
    flex: 1,
    minWidth: 0,
  },
  inviteNameLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  inviteName: {
    flexShrink: 1,
    color: t.colors.text,
  },
  inviteSub: {
    color: t.colors.text3,
    marginTop: t.space.hair,
  },
  inviteStatus: {
    color: t.colors.text3,
  },
  joined: {
    flexShrink: 0,
    maxWidth: 120,
    color: t.colors.text3,
  },
}))
