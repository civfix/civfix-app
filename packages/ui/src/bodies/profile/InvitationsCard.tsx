import React from "react"
import { StyleSheet, View } from "react-native"
import type {
  CleanupMemberRole,
  OrganizationMemberRole,
  PendingEventTeamInviteDTO,
  PendingOrganizationInviteDTO,
} from "@civfix/contract"
import { EmptyState, SectionHeader } from "../../primitives"
import { useT } from "../../i18n"
import { makeThemedStyles } from "../../theme"
import { iconMap } from "../../typography"
import { RowsSkeleton } from "../host/HostSkeletons"
import { EventInviteRow, OrgInviteRow } from "./InviteRows"
import { inviteRowSlice } from "./invitesModel"

export interface InvitationsCardProps {
  eventInvites: readonly PendingEventTeamInviteDTO[]
  orgInvites: readonly PendingOrganizationInviteDTO[]
  invitesPending: boolean
  invitesError: boolean
  onRetryInvites: () => void
  eventRoleLabel: (role: CleanupMemberRole) => string
  orgRoleLabel: (role: OrganizationMemberRole) => string
  pendingEventInviteId: string | null
  pendingOrgInviteId: string | null
  onAcceptEventInvite: (inviteId: string) => void
  onDeclineEventInvite: (inviteId: string) => void
  onAcceptOrgInvite: (inviteId: string) => void
  onDeclineOrgInvite: (inviteId: string) => void
}

export function InvitationsCard({
  eventInvites,
  orgInvites,
  invitesPending,
  invitesError,
  onRetryInvites,
  eventRoleLabel,
  orgRoleLabel,
  pendingEventInviteId,
  pendingOrgInviteId,
  onAcceptEventInvite,
  onDeclineEventInvite,
  onAcceptOrgInvite,
  onDeclineOrgInvite,
}: InvitationsCardProps) {
  const { t } = useT("profile")
  const styles = useStyles()

  const slice = inviteRowSlice(eventInvites, orgInvites)
  const errorNotice = invitesError ? (
    <EmptyState
      kind="error"
      variant="inline"
      icon={iconMap.CloudOff}
      title={t("invites.error_title")}
      body={t("invites.error_body")}
      onRetry={onRetryInvites}
    />
  ) : null
  if (invitesPending && slice.total === 0) return <RowsSkeleton rows={1} />
  if (slice.total === 0 && !errorNotice) return null

  const rows = [
    ...slice.events.map((invite) => (
      <EventInviteRow
        key={invite.id}
        invite={invite}
        roleLabel={eventRoleLabel(invite.role)}
        pending={pendingEventInviteId === invite.id}
        onAccept={onAcceptEventInvite}
        onDecline={onDeclineEventInvite}
      />
    )),
    ...slice.orgs.map((invite) => (
      <OrgInviteRow
        key={invite.id}
        invite={invite}
        roleLabel={orgRoleLabel(invite.role)}
        pending={pendingOrgInviteId === invite.id}
        onAccept={onAcceptOrgInvite}
        onDecline={onDeclineOrgInvite}
      />
    )),
  ]

  // Above the tabs because each one waits for an answer; drawn as a plain section like the rest of the
  // profile, so it is the words and the Accept buttons that pull the eye, not a box.
  return (
    <View style={styles.section}>
      <SectionHeader title={t("invites.section")} style={styles.header} />
      {rows.map((row, index) => (
        <View key={row.key} style={index < rows.length - 1 ? styles.divider : null}>
          {row}
        </View>
      ))}
      {errorNotice}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  section: {
    marginTop: t.space["5"],
  },
  header: {
    marginBottom: 0,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
}))
