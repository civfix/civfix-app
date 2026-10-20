import React from "react"
import { ConfirmSheet } from "../primitives/ConfirmSheet"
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
  const { t } = useT("event-detail")
  const waitlist = kind === "waitlist"
  const body =
    kind === "waitlist"
      ? t("leave.body_waitlist")
      : kind === "registration"
        ? t("leave.body_registration", { count: spots })
        : slotTitle
          ? t("leave.body_slot", { slot: slotTitle })
          : t("leave.body_member")

  return (
    <ConfirmSheet
      visible={visible}
      title={waitlist ? t("leave.title_waitlist") : t("leave.title")}
      body={body}
      cancelLabel={t("common:cancel")}
      confirmLabel={waitlist ? t("leave.confirm_waitlist") : t("leave.confirm")}
      pending={pending}
      error={error ?? null}
      onCancel={onClose}
      onConfirm={onConfirm}
    />
  )
}
