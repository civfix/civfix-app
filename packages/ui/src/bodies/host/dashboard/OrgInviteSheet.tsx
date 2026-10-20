import React from "react"
import { useTheme } from "../../../theme"
import { Text } from "../../../typography"
import { Button, ChoiceField, ModalCardSheet } from "../../../primitives"
import { useT } from "../../../i18n"
import { useInviteOrganizationMember } from "../../../data/hooks/orgs"
import { InviteIdentifierFields } from "../InviteIdentifierFields"
import { useInviteForm } from "../useInviteForm"
import {
  ORG_SETTABLE_ROLES,
  orgInviteErrorKey,
  orgInviteIdentifierErrorKey,
  type OrgSettableRole,
} from "./dashboardModel"

const DEFAULT_INVITE_ROLE: OrgSettableRole = "member"

export interface OrgInviteSheetProps {
  visible: boolean
  orgId: string
  onClose: () => void
}

export function OrgInviteSheet({ visible, orgId, onClose }: OrgInviteSheetProps) {
  const th = useTheme()
  const { t } = useT("event-dashboard")
  const { t: tEnums } = useT("enums")
  const invite = useInviteOrganizationMember(orgId)
  const form = useInviteForm<OrgSettableRole>({
    invite,
    defaultRole: DEFAULT_INVITE_ROLE,
    t,
    identifierErrorKey: orgInviteIdentifierErrorKey,
    errorKey: orgInviteErrorKey,
    onClose,
  })
  const { role, setRole } = form

  return (
    <ModalCardSheet
      visible={visible}
      onClose={onClose}
      onClosed={form.onClosed}
      onCommit={form.submit}
      title={t("team.invite_title")}
      dismissLabel={t("team.invite_dismiss_a11y")}
      backdropDismissDisabled={invite.isPending}
      error={form.errorText}
      actions={
        <>
          <Button
            variant="secondary"
            label={t("common:cancel")}
            onPress={onClose}
            disabled={invite.isPending}
          />
          <Button
            label={t("team.invite_send")}
            onPress={form.submit}
            loading={invite.isPending}
            disabled={!form.canSubmit}
          />
        </>
      }
    >
      <InviteIdentifierFields
        labels={{
          kind: t("team.invite_identifier_kind"),
          byEmail: t("team.by_email"),
          byHandle: t("team.by_handle"),
          email: t("team.email"),
          handle: t("team.handle"),
        }}
        identifierKind={form.identifierKind}
        identifier={form.identifier}
        onPickKind={form.onPickKind}
        focused={form.identifierFocused}
        onFocusChange={form.setIdentifierFocused}
        onChangeIdentifier={form.setIdentifier}
        disabled={invite.isPending}
      />

      <ChoiceField
        label={t("team.invite_role")}
        options={ORG_SETTABLE_ROLES.map((option) => ({
          key: option,
          label: tEnums(`organizationMemberRole.${option}`),
          sub: t(`team.role_hint_${option}`),
        }))}
        value={role}
        onChange={setRole}
        disabled={invite.isPending}
      />

      {form.identifierKind === "email" ? (
        <Text variant="footnote" color={th.colors.text2}>
          {t("team.invite_privacy_note")}
        </Text>
      ) : null}
    </ModalCardSheet>
  )
}
