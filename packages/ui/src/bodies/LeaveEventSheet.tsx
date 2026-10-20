import React, { useCallback } from "react"
import { Button } from "../primitives/Button"
import { ModalCardSheet } from "../primitives/ModalCardSheet"
import { Text } from "../typography"
import { useTheme } from "../theme"
import { useT } from "../i18n"

export type LeaveEventKind = "member" | "registration" | "waitlist"

export interface LeaveEventSheetProps {
  visible: boolean
  kind: LeaveEventKind
  /** The slot the viewer gives up, named in the body so the cost is plain. */
  slotTitle?: string | null
  /** How many spots a registration releases. */
  spots?: number
  pending: boolean
  error?: string | null
  onConfirm: () => void
  onClose: () => void
}

/**
 * The one way out of an event, for a member and a ticketed registration alike: leaving gives up a slot or
 * spots someone else may take at once, and drops the event chat, so it is confirmed. Cancel comes first
 * and the destructive button repeats the question's verb (DECISIONS: destructive confirms).
 */
export function LeaveEventSheet({ visible, kind, slotTitle, spots = 1, pending, error, onConfirm, onClose }: LeaveEventSheetProps) {
  const th = useTheme()
  const { t } = useT("event-detail")
  const waitlist = kind === "waitlist"

  const dismiss = useCallback(() => {
    if (!pending) onClose()
  }, [onClose, pending])
  const confirm = useCallback(() => {
    if (!pending) onConfirm()
  }, [onConfirm, pending])

  const body =
    kind === "waitlist"
      ? t("leave.body_waitlist")
      : kind === "registration"
        ? t("leave.body_registration", { count: spots })
        : slotTitle
          ? t("leave.body_slot", { slot: slotTitle })
          : t("leave.body_member")

  return (
    <ModalCardSheet
      visible={visible}
      onClose={dismiss}
      onCommit={confirm}
      title={waitlist ? t("leave.title_waitlist") : t("leave.title")}
      dismissLabel={t("common:dismiss")}
      backdropDismissDisabled={pending}
      error={error ?? null}
      actions={
        <>
          <Button variant="secondary" label={t("common:cancel")} disabled={pending} onPress={dismiss} />
          <Button
            variant="destructive"
            label={waitlist ? t("leave.confirm_waitlist") : t("leave.confirm")}
            onPress={confirm}
            loading={pending}
            disabled={pending}
          />
        </>
      }
    >
      <Text variant="body" color={th.colors.text2}>
        {body}
      </Text>
    </ModalCardSheet>
  )
}
