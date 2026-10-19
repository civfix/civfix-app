import React, { useCallback } from "react"
import { View, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useOpenExternal } from "../capabilities"
import { useT } from "../i18n"
import { Button } from "./Button"
import { openDonate } from "./donateTarget"
import { donationUrlHost, safeDonationUrl } from "./donationUrl"

export interface DonateBlockProps {
  url: string | null | undefined
  ownerName: string
}

export function DonateBlock({ url, ownerName }: DonateBlockProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("donation-link")
  const openExternal = useOpenExternal()
  const safeUrl = safeDonationUrl(url)

  const onPress = useCallback(() => {
    if (!safeUrl) return
    openDonate({ url: safeUrl, openExternal })
  }, [openExternal, safeUrl])

  if (!safeUrl) return null

  const host = donationUrlHost(safeUrl)
  const supports = t("card.supports", { name: ownerName })
  const openLabel = t("card.open_a11y", { name: ownerName, host })

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Icon icon={iconMap.HandHeart} size="md" color={th.colors.action} />
        <Text variant="headline" style={styles.title}>{t("card.title")}</Text>
      </View>
      <Text variant="footnote" style={styles.body}>{supports}</Text>
      <Button
        label={t("card.open")}
        icon={iconMap.ExternalLink}
        onPress={onPress}
        accessibilityLabel={openLabel}
      />
      <View style={styles.hostRow}>
        <Icon icon={iconMap.ExternalLink} size="sm" color={th.colors.text3} />
        <Text variant="caption" style={styles.host} numberOfLines={1}>
          {host}
        </Text>
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    gap: t.space["2"],
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  title: {
    color: t.colors.text,
  },
  body: {
    color: t.colors.text2,
  },
  hostRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  host: {
    flexShrink: 1,
    color: t.colors.text3,
  },
}))
