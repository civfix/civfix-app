import React, { useCallback } from "react"
import { Text } from "../typography"
import { useTheme } from "../theme"
import { Button } from "./Button"
import { ModalCardSheet } from "./ModalCardSheet"

export interface ConfirmSheetProps {
  visible: boolean
  /** The question ("Leave this event?", "Block Rosa?"). */
  title: string
  /** One line of what follows. */
  body: React.ReactNode
  /** A field the act needs (a cancellation reason), drawn under the line of consequence. */
  children?: React.ReactNode
  cancelLabel: string
  /** Repeats the question's verb and object ("Leave event", "Delete post"). */
  confirmLabel: string
  tone?: "destructive" | "default"
  pending?: boolean
  /** The act cannot be taken yet (a required reason is empty). */
  confirmDisabled?: boolean
  error?: string | null
  onCancel: () => void
  /** Closing by backdrop or Escape when that differs from the way back ("Keep editing" reopens the draft). */
  onDismiss?: () => void
  onConfirm: () => void
  onClosed?: () => void
}

/**
 * The one confirm for an act that cannot be taken back (DECISIONS "One confirm"): a sheet with the question
 * as its title, one line of consequence, then the way back first and the act last, compact and right-aligned.
 * While the act is pending neither the backdrop nor the way back can drop the sheet mid-request.
 */
export function ConfirmSheet({
  visible,
  title,
  body,
  cancelLabel,
  confirmLabel,
  tone = "destructive",
  pending = false,
  confirmDisabled = false,
  error = null,
  onCancel,
  onDismiss,
  onConfirm,
  onClosed,
  children,
}: ConfirmSheetProps) {
  const th = useTheme()
  const cancel = useCallback(() => {
    if (!pending) onCancel()
  }, [onCancel, pending])
  const dismiss = useCallback(() => {
    if (!pending) (onDismiss ?? onCancel)()
  }, [onCancel, onDismiss, pending])
  const confirm = useCallback(() => {
    if (!pending && !confirmDisabled) onConfirm()
  }, [onConfirm, pending, confirmDisabled])
  return (
    <ModalCardSheet
      visible={visible}
      onClose={dismiss}
      onClosed={onClosed}
      onCommit={confirm}
      title={title}
      dismissLabel={cancelLabel}
      backdropDismissDisabled={pending}
      error={error}
      actions={
        <>
          <Button variant="secondary" label={cancelLabel} disabled={pending} onPress={cancel} />
          <Button
            variant={tone === "destructive" ? "destructive" : "primary"}
            label={confirmLabel}
            onPress={confirm}
            loading={pending}
            disabled={pending || confirmDisabled}
          />
        </>
      }
    >
      {typeof body === "string" ? (
        <Text variant="footnote" color={th.colors.text2}>
          {body}
        </Text>
      ) : (
        body
      )}
      {children}
    </ModalCardSheet>
  )
}
