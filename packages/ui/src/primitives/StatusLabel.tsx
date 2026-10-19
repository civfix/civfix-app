import React from "react"
import { View } from "react-native"
import { type ReportStatus } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { citizenStatusLabel } from "./reportTimelineLabels"
import { statusTone } from "./StatusBadge"

export interface StatusLabelProps {
  status: ReportStatus
  /** `footnote` inside rows and meta lines, `headline` where the status leads a detail screen. */
  size?: "footnote" | "headline"
}

/**
 * A report's status as a word with a dot in the status colour, no pill: rows and detail screens set it
 * inline with the meta text, so it reads as a fact rather than a badge competing with the title.
 */
export function StatusLabel({ status, size = "footnote" }: StatusLabelProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const tone = statusTone(status, th)
  return (
    <View style={styles.row}>
      <View style={[styles.dot, size === "headline" ? styles.dotLarge : null, { backgroundColor: tone.fg }]} />
      <Text variant={size === "headline" ? "headline" : "footnoteStrong"} color={tone.fg} numberOfLines={1}>
        {citizenStatusLabel(t, status)}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    flexShrink: 0,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: t.radius.pill,
  },
  dotLarge: {
    width: 8,
    height: 8,
  },
}))
