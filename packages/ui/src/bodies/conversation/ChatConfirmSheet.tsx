import React from "react"
import { Button, ModalCardSheet } from "../../primitives"
import { Text } from "../../typography"
import { useTheme } from "../../theme"

/**
 * The one confirm for leaving a chat or blocking someone from it: the question as the title, one line of
 * what follows, then Cancel and the destructive button last, whose label repeats the question's verb
 * (DECISIONS "Destructive confirms"). The conversation header, chat info and group info all open this.
 */
export function ChatConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  visible: boolean
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  pending: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: () => void
}) {
  const th = useTheme()
  return (
    <ModalCardSheet
      visible={visible}
      onClose={onCancel}
      title={title}
      dismissLabel={cancelLabel}
      error={error ?? null}
      actions={
        <>
          <Button variant="secondary" label={cancelLabel} onPress={onCancel} />
          <Button variant="destructive" label={confirmLabel} onPress={onConfirm} loading={pending} disabled={pending} />
        </>
      }
    >
      <Text variant="footnote" color={th.colors.text2}>
        {body}
      </Text>
    </ModalCardSheet>
  )
}
