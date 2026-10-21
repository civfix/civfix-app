import React from "react"
import type { EventTeamRole } from "@civfix/contract"
import { useTheme } from "../../theme"
import { Text } from "../../typography"
import { Button, ChoiceField, ModalCardSheet } from "../../primitives"
import { useT } from "../../i18n"
import { useInviteEventTeamMember } from "../../data/hooks/host"
import { eventTeamTiers } from "../../data/eventTeamTiers"
import { inviteErrorKey, inviteIdentifierErrorKey } from "./hostTeamModel"
import { InviteIdentifierFields } from "./InviteIdentifierFields"
import { useInviteForm } from "./useInviteForm"

const DEFAULT_INVITE_ROLE: EventTeamRole = "staff"

export interface HostTeamInviteSheetProps {
  visible: boolean
  cleanupId: string
  onClose: () => void
}

export function HostTeamInviteSheet({ visible, cleanupId, onClose }: HostTeamInviteSheetProps) {
  const th = useTheme()
  const { t } = useT("host-team")
  const invite = useInviteEventTeamMember(cleanupId)
  const form = useInviteForm<EventTeamRole>({
    invite,
    defaultRole: DEFAULT_INVITE_ROLE,
    t,
    identifierErrorKey: inviteIdentifierErrorKey,
    errorKey: inviteErrorKey,
    onClose,
  })
  const { role, setRole } = form

  const tiers = eventTeamTiers()

  return (
    <ModalCardSheet
      visible={visible}
      onClose={onClose}
      onClosed={form.onClosed}
      onCommit={form.submit}
      title={t("invite.title")}
      dismissLabel={t("invite.dismiss_a11y")}
      backdropDismissDisabled={invite.isPending}
      error={form.errorText}
      actions={
        <>
          <Button variant="secondary"
            label={t("common:cancel")}
            onPress={onClose}
            disabled={invite.isPending}
          />
          <Button
            label={t("invite.send")}
            onPress={form.submit}
            loading={invite.isPending}
            disabled={!form.canSubmit}
          />
        </>
      }
    >
      <InviteIdentifierFields
        labels={{
          kind: t("invite.identifier_kind"),
          byEmail: t("invite.by_email"),
          byHandle: t("invite.by_handle"),
          email: t("invite.email"),
          handle: t("invite.handle"),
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
        label={t("invite.role")}
        options={tiers.map((tier) => ({ key: tier.role, label: t(tier.labelKey), sub: t(tier.hintKey) }))}
        value={role}
        onChange={setRole}
        disabled={invite.isPending}
      />

      {form.identifierKind === "email" ? (
        <Text variant="footnote" color={th.colors.text2}>
          {t("invite.privacy_note")}
        </Text>
      ) : null}
    </ModalCardSheet>
  )
}
