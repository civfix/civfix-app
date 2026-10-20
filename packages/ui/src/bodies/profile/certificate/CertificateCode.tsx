import React from "react"
import { View } from "react-native"
import { formatCertificateCode } from "@civfix/contract"
import { useTheme, webSelectableText } from "../../../theme"
import { Text, iconMap } from "../../../typography"
import { IconButton } from "../../../primitives"
import { useT } from "../../../i18n"
import { useCertificateCardStyles } from "./certificateCardStyles"

export function CertificateCopyButton({ onPress }: { onPress: () => void }) {
  const { t } = useT("volunteer-hours")
  return <IconButton icon={iconMap.Copy} accessibilityLabel={t("transcript.copy_a11y")} onPress={onPress} />
}

/**
 * The code is the one string a person retypes (a registrar checks it), so it is the one mono string on the
 * profile. The copy button sits BESIDE the code, never wrapping it: no nested Pressable in the sheet.
 */
export function CertificateCode({
  code,
  canCopy,
  onCopy,
}: {
  code: string
  canCopy: boolean
  onCopy: (text: string) => void
}) {
  const styles = useCertificateCardStyles()
  const th = useTheme()
  const { t } = useT("volunteer-hours")
  const formatted = formatCertificateCode(code)
  return (
    <View style={styles.codeRow}>
      <View style={styles.codeCopy}>
        <Text variant="footnote" color={th.colors.text2}>
          {t("transcript.code_label")}
        </Text>
        <Text
          variant="mono"
          style={webSelectableText}
          accessibilityLabel={t("transcript.code_a11y", { code: formatted })}
        >
          {formatted}
        </Text>
      </View>
      {canCopy ? <CertificateCopyButton onPress={() => onCopy(formatted)} /> : null}
    </View>
  )
}
