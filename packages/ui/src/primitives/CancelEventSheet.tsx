import React, { useCallback, useState } from "react"
import { MAX_EVENT_CANCEL_REASON } from "@civfix/contract"
import { TextField } from "./TextField"
import { useTheme } from "../theme"
import { Text } from "../typography"
import { Button } from "./Button"
import { ModalCardSheet } from "./ModalCardSheet"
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
  const th = useTheme()
  const { t } = useT("event-cancel")
  const [reason, setReason] = useState("")

  useResetOnOpen(visible, () => setReason(""))

  const commit = useCallback(() => {
    if (pending) return
    const trimmed = reason.trim()
    onConfirm(trimmed.length > 0 ? trimmed : undefined)
  }, [pending, reason, onConfirm])

  return (
    <ModalCardSheet
      visible={visible}
      onClose={onClose}
      onCommit={commit}
      title={t("title")}
      dismissLabel={t("a11y.dismiss")}
      error={error}
      actions={
        <>
          <Button variant="secondary" label={t("actions.keep")} onPress={onClose} />
          <Button
            label={t("actions.confirm")}
            variant="destructive"
            onPress={commit}
            loading={pending}
            disabled={pending}
          />
        </>
      }
    >
      <Text variant="body" color={th.colors.text2}>
        {t("caption")}
      </Text>

      <TextField
        label={t("reason.label")}
        value={reason}
        onChangeText={(next) => setReason(next.slice(0, MAX_EVENT_CANCEL_REASON))}
        editable={!pending}
        multiline
        maxLength={MAX_EVENT_CANCEL_REASON}
      />
    </ModalCardSheet>
  )
}
