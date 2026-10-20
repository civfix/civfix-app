import React, { useCallback, useState } from "react"
import { MAX_EVENT_RESOURCES_MESSAGE } from "@civfix/contract"
import { TextField } from "./TextField"
import { useTheme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { Button } from "./Button"
import { ModalCardSheet } from "./ModalCardSheet"
import { useResetOnOpen } from "./useModalClosed"

export interface RequestResourcesSheetProps {
  visible: boolean
  pending?: boolean
  error?: string | null
  cityName?: string | null
  onSubmit: (message: string) => void
  onClose: () => void
}

export function RequestResourcesSheet({
  visible,
  pending = false,
  error,
  cityName,
  onSubmit,
  onClose,
}: RequestResourcesSheetProps) {
  const th = useTheme()
  const { t } = useT("event-resources")
  const [message, setMessage] = useState("")

  useResetOnOpen(visible, () => setMessage(""))

  const canSubmit = !pending && message.trim().length > 0

  const commit = useCallback(() => {
    if (!canSubmit) return
    onSubmit(message.trim())
  }, [canSubmit, message, onSubmit])

  return (
    <ModalCardSheet
      visible={visible}
      onClose={onClose}
      onCommit={commit}
      title={t("title")}
      dismissLabel={t("dismiss_a11y")}
      error={error}
      actions={
        <>
          <Button variant="secondary" label={t("cancel")} onPress={onClose} />
          <Button label={t("submit")} onPress={commit} loading={pending} disabled={!canSubmit} />
        </>
      }
    >
      <Text variant="body" color={th.colors.text2}>
        {t("caption", { city: cityName ?? t("city_fallback") })}
      </Text>

      <TextField
        label={t("message_label")}
        value={message}
        onChangeText={(next) => setMessage(next.slice(0, MAX_EVENT_RESOURCES_MESSAGE))}
        editable={!pending}
        multiline
        maxLength={MAX_EVENT_RESOURCES_MESSAGE}
      />
    </ModalCardSheet>
  )
}
