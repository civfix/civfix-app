import React from "react"
import { View, StyleSheet } from "react-native"
import { BadgeCheck } from "lucide-react-native/icons"
import { useTheme } from "../theme"
import { useT } from "../i18n"
import { ICON_SIZE } from "../typography"

export type VerifiedBadgeSize = "sm" | "md"

export interface VerifiedBadgeProps {
  size?: VerifiedBadgeSize
  color?: string
  label?: string
}

const SIZES: Record<VerifiedBadgeSize, number> = { sm: ICON_SIZE.sm, md: ICON_SIZE.md }

export function VerifiedBadge({ size = "sm", color, label }: VerifiedBadgeProps) {
  const { t } = useT("common")
  const th = useTheme()
  const glyph = SIZES[size]
  return (
    <View
      style={styles.wrap}
      accessibilityRole="image"
      accessibilityLabel={label ?? t("verified_badge")}
    >
      <BadgeCheck
        size={glyph}
        color={th.colors.onAction}
        fill={color ?? th.colors.verified}
        strokeWidth={2}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
})
