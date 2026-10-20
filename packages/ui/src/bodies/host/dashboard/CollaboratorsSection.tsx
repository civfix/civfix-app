import React, { useCallback, useMemo, useState } from "react"
import { View } from "react-native"
import type { OrganizationDTO, OrganizationInviteDTO, OrganizationMemberDTO } from "@civfix/contract"
import { DELETED_USER_LABEL, appErrorCode } from "@civfix/contract"
import { MIN_TOUCH_TARGET, makeThemedStyles, useTheme } from "../../../theme"
import { Text, TextLink, iconMap } from "../../../typography"
import type { IconName } from "../../../typography"
import {
  Avatar,
  Button,
  EmptyState,
  IconButton,
  RowIcon,
  LIST_LEADING,
  ListRow,
  ModalCardSheet,
  PopoverMenu,
  SectionHeader,
  useToast,
  usePopoverAnchor,
} from "../../../primitives"
import type { AnchorRect, PopoverMenuItem } from "../../../primitives"
import { useAuthState } from "../../../data"
import {
  organizationMemberRows,
  useOrganizationInvites,
  useOrganizationMembers,
  useRemoveOrganizationMember,
  useRevokeOrganizationInvite,
  useSetOrganizationMemberRole,
} from "../../../data/hooks/orgs"
import { useT } from "../../../i18n"
import { useNavStore } from "../../../nav"
import { RowsSkeleton } from "../HostSkeletons"
import { lastAdminSeat } from "../orgManageModel"
import { OrgInviteSheet } from "./OrgInviteSheet"
import {
  canManageOrgTeam,
  canSetOrgMemberRole,
  collaboratorErrorKey,
  orderedOrgMembers,
  orgInviteQuotaReached,
  orgMemberActions,
  orgMemberHasActions,
  pendingOrgInvites,
  type OrgSettableRole,
} from "./dashboardModel"

const CLOSED = "closed"

const ACTIONS = "actions"


function MemberRow({
  member,
  viewerId,
  canManage,
  canSetRole,
  lastAdmin,
  pending,
  onOpenPerson,
  onSetRole,
  onRemove,
}: {
  member: OrganizationMemberDTO
  viewerId: string | null
  canManage: boolean
  canSetRole: boolean
  lastAdmin: boolean
  pending: boolean
  onOpenPerson: (navId: string) => void
  onSetRole: (userId: string, role: OrgSettableRole) => void
  onRemove: (member: OrganizationMemberDTO) => void
}) {
  const th = useTheme()
  const { t } = useT("event-dashboard")
  const { t: tEnums } = useT("enums")
  const [menuStep, setMenuStep] = useState<string>(CLOSED)
  const [menuRect, setMenuRect] = useState<AnchorRect | null>(null)
  const { ref: menuAnchorRef, measure: measureMenu } = usePopoverAnchor(setMenuRect)
  const actions = orgMemberActions({ member, viewerId, canManage, canSetRole, lastAdmin })
  const person = member.person
  const roleLabel = tEnums(`organizationMemberRole.${member.role}`)

  if (person.deleted) {
    return (
      <ListRow
        leading={<Avatar name={DELETED_USER_LABEL} seed={person.id} size={LIST_LEADING} />}
        title={DELETED_USER_LABEL}
        titleLines={1}
        sub={roleLabel}
        inset="none"
      />
    )
  }

  const items: PopoverMenuItem[] = [
    ...actions.roles.map((role) => ({
      key: `role-${role}`,
      label: t("team.make_role", { role: tEnums(`organizationMemberRole.${role}`) }),
      icon: (role === "member" ? "UserMinus" : "UserPlus") as IconName,
      disabled: pending,
      onPress: () => onSetRole(person.id, role),
    })),
    ...(actions.canRemove
      ? [
          {
            key: "remove",
            label: t("team.remove"),
            icon: "UserMinus" as const,
            destructive: true,
            onPress: () => {
              setMenuStep(CLOSED)
              onRemove(member)
            },
          },
        ]
      : []),
  ]
  const hasKebab = orgMemberHasActions(actions)

  return (
    <>
      <ListRow
        leading={
          <Avatar
            name={person.name}
            seed={person.id}
            photoUrl={person.avatarUrl}
            gradient={person.avatar ?? null}
            size={LIST_LEADING}
          />
        }
        title={person.name}
        titleLines={1}
        sub={roleLabel}
        inset="none"
        accessibilityLabel={t("team.open_person_a11y", { name: person.name })}
        onPress={() => onOpenPerson(person.handle ?? person.id)}
        trailing={
          hasKebab ? (
            <IconButton
              ref={menuAnchorRef}
              icon={iconMap.Ellipsis}
              color={th.colors.text3}
              onPress={() => {
                measureMenu()
                setMenuStep(ACTIONS)
              }}
              accessibilityLabel={t("team.actions_a11y", { name: person.name })}
              accessibilityState={{ expanded: menuStep !== CLOSED }}
            />
          ) : null
        }
      />
      {hasKebab ? (
        <PopoverMenu
          visible={menuStep === ACTIONS}
          anchorRect={menuRect}
          onClose={() => setMenuStep(CLOSED)}
          items={items}
        />
      ) : null}
    </>
  )
}

function PendingInviteRow({
  invite,
  pending,
  onRevoke,
}: {
  invite: OrganizationInviteDTO
  pending: boolean
  onRevoke: (inviteId: string) => void
}) {
  const { t } = useT("event-dashboard")
  const { t: tEnums } = useT("enums")
  const name =
    invite.user?.handle ?? invite.user?.name ?? invite.email ?? t("team.invite_unknown")
  return (
    <ListRow
      leading={<RowIcon icon="Mail" />}
      title={name}
      titleLines={1}
      inset="none"
      sub={t("team.invite_row_sub", {
        role: tEnums(`organizationMemberRole.${invite.role}`),
      })}
      trailing={
        <TextLink
          variant="footnoteStrong"
          standalone
          disabled={pending}
          accessibilityLabel={t("team.revoke")}
          onPress={() => onRevoke(invite.id)}
        >
          {t("team.revoke")}
        </TextLink>
      }
    />
  )
}

export interface CollaboratorsSectionProps {
  org: OrganizationDTO
}

export function CollaboratorsSection({ org }: CollaboratorsSectionProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-dashboard")
  const toast = useToast()

  const canManage = canManageOrgTeam(org.myRole)
  const canSetRole = canSetOrgMemberRole(org.myRole)
  const viewerId = useAuthState().user?.id ?? null

  const membersQuery = useOrganizationMembers(org.id, { enabled: canManage })
  const invitesQuery = useOrganizationInvites(org.id, { enabled: canManage })
  const setRole = useSetOrganizationMemberRole(org.id)
  const removeMember = useRemoveOrganizationMember(org.id)
  const revokeInvite = useRevokeOrganizationInvite(org.id)

  const [inviteOpen, setInviteOpen] = useState(false)

  const members = useMemo(
    () => orderedOrgMembers(organizationMemberRows(membersQuery.data?.pages)),
    [membersQuery.data],
  )
  const invites = useMemo(() => pendingOrgInvites(invitesQuery.data ?? []), [invitesQuery.data])
  const lastAdmin = !membersQuery.hasNextPage && lastAdminSeat(members)
  const quotaReached = orgInviteQuotaReached(invitesQuery.data ?? [])
  const managePending = setRole.isPending || removeMember.isPending

  const onError = useCallback(
    (err: unknown) => {
      toast.show(t(collaboratorErrorKey(appErrorCode(err))), { variant: "error" })
    },
    [t, toast],
  )

  const onOpenPerson = useCallback((navId: string) => {
    useNavStore.getState().push({ kind: "person", id: navId })
  }, [])

  const onSetRole = useCallback(
    (userId: string, role: OrgSettableRole) => {
      setRole.mutate({ userId, role }, { onError })
    },
    [onError, setRole],
  )

  const [pendingRemove, setPendingRemove] = useState<OrganizationMemberDTO | null>(null)
  const onConfirmRemove = useCallback(() => {
    if (pendingRemove === null) return
    removeMember.mutate(
      { userId: pendingRemove.person.id },
      {
        onSuccess: () => setPendingRemove(null),
        onError: (err) => {
          setPendingRemove(null)
          onError(err)
        },
      },
    )
  }, [onError, pendingRemove, removeMember])

  const onRevoke = useCallback(
    (inviteId: string) => {
      // The row leaving the list says it was revoked.
      revokeInvite.mutate({ inviteId }, { onError })
    },
    [onError, revokeInvite],
  )

  if (!canManage) return null

  if (membersQuery.isPending) return <RowsSkeleton rows={3} />

  const invite = (
    <Button
      label={t("team.invite")}
      variant="secondary"
      size="compact"
      disabled={quotaReached}
      onPress={() => setInviteOpen(true)}
    />
  )

  if (membersQuery.isError) {
    return (
      <View>
        <SectionHeader title={t("team.section")} trailing={invite} />
        <EmptyState
          kind="error"
          variant="inline"
          title={t("team.error_title")}
          body={t("team.error_body")}
          onRetry={() => void membersQuery.refetch()}
        />
        <OrgInviteSheet visible={inviteOpen} orgId={org.id} onClose={() => setInviteOpen(false)} />
      </View>
    )
  }

  const notes = invitesQuery.isError ? [t("team.invites_error")] : []

  return (
    // The event team's anatomy (Host tools > Team): a section header with Invite, then flat person rows.
    <View>
      <SectionHeader title={t("team.section_count", { count: members.length })} trailing={invite} />
      <View>
        {quotaReached ? (
          <View style={styles.noteRow}>
            <Text variant="footnote">{t("team.invite_quota")}</Text>
          </View>
        ) : null}
        {members.length === 0 && invites.length === 0 ? (
          <View style={styles.noteRow}>
            <Text variant="footnote">{t("team.empty")}</Text>
          </View>
        ) : null}
        {members.map((member) => (
          <MemberRow
            key={member.person.id}
            member={member}
            viewerId={viewerId}
            canManage={canManage}
            canSetRole={canSetRole}
            lastAdmin={lastAdmin}
            pending={managePending}
            onOpenPerson={onOpenPerson}
            onSetRole={onSetRole}
            onRemove={setPendingRemove}
          />
        ))}
        {invites.map((row) => (
          <PendingInviteRow
            key={row.id}
            invite={row}
            pending={revokeInvite.isPending}
            onRevoke={onRevoke}
          />
        ))}
        {membersQuery.hasNextPage ? (
          <View style={styles.moreRow}>
            <TextLink
              variant="footnoteStrong"
              standalone
              accessibilityLabel={t("team.show_more_a11y")}
              disabled={membersQuery.isFetchingNextPage}
              onPress={() => {
                if (!membersQuery.isFetchingNextPage) void membersQuery.fetchNextPage()
              }}
            >
              {membersQuery.isFetchingNextPage ? t("team.loading_more") : t("team.show_more")}
            </TextLink>
          </View>
        ) : null}
        {notes.length > 0 ? (
          <View style={styles.noteRow}>
            {notes.map((note) => (
              <Text key={note} variant="footnote">
                {note}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      <OrgInviteSheet visible={inviteOpen} orgId={org.id} onClose={() => setInviteOpen(false)} />

      <ModalCardSheet
        visible={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        onCommit={onConfirmRemove}
        title={t("team.remove_title", { name: pendingRemove?.person.name ?? "" })}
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
              label={t("team.remove_confirm")}
              variant="destructive"
              onPress={onConfirmRemove}
              loading={removeMember.isPending}
              disabled={removeMember.isPending}
            />
          </>
        }
      >
        <Text variant="footnote" color={th.colors.text2}>
          {t("team.remove_body")}
        </Text>
      </ModalCardSheet>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  noteRow: {
    gap: t.space["1"],
    paddingVertical: t.space["2"],
  },
  moreRow: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TOUCH_TARGET,
  },
}))
