import React from "react"
import { View } from "react-native"
import { MS_PER_MINUTE, type ServiceHoursCertificateDTO } from "@civfix/contract"
import { useTheme, webSelectableText } from "../../../theme"
import { Icon, Text, iconMap } from "../../../typography"
import { Button } from "../../../primitives"
import { useT } from "../../../i18n"
import { certificateExpiryLabel } from "../../serviceCertificate"
import { CertificateCopyButton } from "./CertificateCode"
import { useCertificateCardStyles } from "./certificateCardStyles"

/** Whole minutes of link life left, floored at 0 (the card has already flipped to `expired` by then). */
function minutesLeft(expiresAt: string, now: number): number {
  const at = new Date(expiresAt).getTime()
  if (Number.isNaN(at)) return 0
  return Math.max(0, Math.ceil((at - now) / MS_PER_MINUTE))
}

/**
 * The second phase: the document exists and its link is live. "Open PDF" is the one primary because it is
 * the reason the person pressed "Create transcript"; the countdown says how long the link lasts and that
 * the code outlives it.
 */
export function CertificateIssuedPanel({
  certificate,
  urlExpiresAt,
  now,
  canCopy,
  canOpen,
  onCopy,
  onOpen,
  onShare,
}: {
  certificate: ServiceHoursCertificateDTO
  urlExpiresAt: string | null
  now: number
  canCopy: boolean
  canOpen: boolean
  onCopy: (text: string) => void
  onOpen: () => void
  onShare: () => void
}) {
  const styles = useCertificateCardStyles()
  const th = useTheme()
  const { t } = useT("volunteer-hours")
  const soon = urlExpiresAt ? certificateExpiryLabel(urlExpiresAt, now) === "soon" : false
  return (
    <View style={styles.readyPanel}>
      <View style={styles.readyHead}>
        <Icon icon={iconMap.CheckCircle2} size="sm" color={th.colors.success} />
        <Text variant="footnoteStrong" color={th.colors.success}>
          {t("transcript.ready")}
        </Text>
      </View>
      <View style={styles.actions}>
        {canOpen ? (
          <Button
            label={t("transcript.open")}
            accessibilityLabel={t("transcript.open_a11y")}
            icon={iconMap.Download}
            size="compact"
            onPress={onOpen}
          />
        ) : null}
        <Button
          label={t("transcript.share")}
          accessibilityLabel={t("transcript.share_a11y")}
          icon={iconMap.Share}
          variant="secondary"
          size="compact"
          onPress={onShare}
        />
      </View>

      {/* No openExternal seam (a host that cannot hand a URL to a browser): the link becomes
          selectable text plus the optional clipboard capability, so the document is still reachable. */}
      {!canOpen && certificate.url ? (
        <View style={styles.codeRow}>
          <View style={styles.fallbackUrl}>
            <Text variant="footnote" color={th.colors.text2}>
              {t("transcript.link_label")}
            </Text>
            <Text variant="mono" style={webSelectableText}>
              {certificate.url}
            </Text>
          </View>
          {canCopy ? <CertificateCopyButton onPress={() => onCopy(certificate.url ?? "")} /> : null}
        </View>
      ) : null}

      {urlExpiresAt ? (
        <Text variant="footnote" color={soon ? th.colors.warning : th.colors.text2} style={styles.hint}>
          {t("transcript.expires_in", { minutes: minutesLeft(urlExpiresAt, now) })}
        </Text>
      ) : null}
    </View>
  )
}
