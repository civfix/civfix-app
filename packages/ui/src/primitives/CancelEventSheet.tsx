import React, { useCallback, useState } from "react"
import { MAX_EVENT_CANCEL_REASON } from "@civfix/contract"
import { TextField } from "./TextField"
import { ConfirmSheet } from "./ConfirmSheet"
import { useT } from "../i18n"
import { useResetOnOpen } from "./useModalClosed"

export interface CancelEventSheetProps {
  visible: boolean
  pending?: boolean
  error?: string | null
  onConfirm: (reason?: string) => void
  onClose: () => void
}

export function CancelEventSheet({
  visible,
  pending = false,
  error,
  onConfirm,
  onClose,
}: CancelEventSheetProps) {
  const { t } = useT("event-cancel")
  const [reason, setReason] = useState("")

  useResetOnOpen(visible, () => setReason(""))

  const commit = useCallback(() => {
    if (pending) return
    const trimmed = reason.trim()
    onConfirm(trimmed.length > 0 ? trimmed : undefined)
  }, [pending, reason, onConfirm])

  return (
    <ConfirmSheet
      visible={visible}
      title={t("title")}
      body={t("caption")}
      cancelLabel={t("actions.keep")}
      confirmLabel={t("actions.confirm")}
      pending={pending}
      error={error ?? null}
      onCancel={onClose}
      onConfirm={commit}
    >
      <TextField
        label={t("reason.label")}
        value={reason}
        onChangeText={(next) => setReason(next.slice(0, MAX_EVENT_CANCEL_REASON))}
        editable={!pending}
        multiline
        maxLength={MAX_EVENT_CANCEL_REASON}
      />
    </ConfirmSheet>
  )
}
