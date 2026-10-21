import React from "react"
import { View } from "react-native"
import { Button, ConfirmSheet } from "../../../primitives"
import { useT } from "../../../i18n"
import { useCertificateCardStyles } from "./certificateCardStyles"

/**
 * Revoke is the ONLY control over a code that has already been handed to a registrar, so it is a
 * first-class (if low-emphasis) action rather than a hidden one; its question is the shared ConfirmSheet,
 * so it can't sit below the fold where someone taps the verb without reading what it does.
 */
export function CertificateRevokeControl({
  confirming,
  pending,
  onAskConfirm,
  onCancel,
  onConfirm,
}: {
  confirming: boolean
  pending: boolean
  onAskConfirm: () => void
  onCancel: () => void
  onConfirm: () => void
}) {
  const styles = useCertificateCardStyles()
  const { t } = useT("volunteer-hours")

  return (
    <View style={styles.revoke}>
      <Button
        label={t("transcript.revoke")}
        accessibilityLabel={t("transcript.revoke_a11y")}
        variant="tertiary"
        edge="start"
        danger
        size="compact"
        onPress={onAskConfirm}
      />
      <ConfirmSheet
        visible={confirming}
        title={t("transcript.revoke_confirm_title")}
        body={t("transcript.revoke_confirm_body")}
        cancelLabel={t("transcript.revoke_cancel")}
        confirmLabel={t("transcript.revoke_ok")}
        pending={pending}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    </View>
  )
}
