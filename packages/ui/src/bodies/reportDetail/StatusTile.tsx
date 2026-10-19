import React from "react"
import { View } from "react-native"
import { useTheme, type Theme } from "../../theme"
import { Text, Icon, iconMap, type IconName } from "../../typography"
import { useT } from "../../i18n"
import { useGalleryStyles } from "./galleryStyles"

export type StatusTileKind = "processing" | "rejected" | "held"

const statusTile = (t: Theme): Record<StatusTileKind, { icon: IconName; labelKey: string; color: string }> => ({
  processing: { icon: "Clock", labelKey: "gallery.tile_processing", color: t.colors.text3 },
  rejected: { icon: "Ban", labelKey: "gallery.tile_rejected", color: t.colors.danger },
  held: { icon: "AlertCircle", labelKey: "gallery.tile_held", color: t.colors.warning },
})

export function StatusTile({ kind, variant }: { kind: StatusTileKind; variant: "hero" | "thumb" }) {
  const styles = useGalleryStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const { icon, labelKey, color } = statusTile(th)[kind]
  const label = t(labelKey)
  if (variant === "thumb") {
    return (
      <View style={[styles.thumb, styles.thumbStatus]} accessible accessibilityRole="image" accessibilityLabel={label}>
        <Icon icon={iconMap[icon]} size="sm" color={color} />
      </View>
    )
  }
  return (
    <View style={styles.statusHero}>
      <Icon icon={iconMap[icon]} size="lg" color={color} />
      <Text variant="footnoteStrong" style={styles.statusHeroText}>{label}</Text>
    </View>
  )
}
