import React from "react"
import { View } from "react-native"
import { useTheme } from "../../../theme"
import { Text } from "../../../typography"
import { Button } from "../../../primitives"
import { useT } from "../../../i18n"
import { useCertificateCardStyles } from "./certificateCardStyles"

/**
 * Revoke is the ONLY control over a code that has already been handed to a registrar, so it is a
 * first-class (if low-emphasis) action rather than a hidden one. The confirm is an INLINE two-button block:
 * a `Modal` inside the profile sheet is the banned pattern.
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
  const th = useTheme()
  const { t } = useT("volunteer-hours")

  if (!confirming) {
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
      </View>
    )
  }

  return (
    <View style={styles.confirm}>
      <Text variant="footnote" color={th.colors.text}>
        {t("transcript.revoke_confirm")}
      </Text>
      <View style={styles.actions}>
        <Button label={t("transcript.revoke_cancel")} variant="secondary" size="compact" onPress={onCancel} />
        <Button
          label={t("transcript.revoke_ok")}
          variant="destructive"
          size="compact"
          loading={pending}
          onPress={onConfirm}
        />
      </View>
    </View>
  )
}
