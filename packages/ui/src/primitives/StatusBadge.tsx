import React from "react"
import { View } from "react-native"
import { type ReportStatus } from "@civfix/contract"
import { makeThemedStyles, useTheme, type Theme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { citizenStatusLabel } from "./reportTimelineLabels"

type Tone = { fg: string; bg: string }

/** The one status palette, shared by the badge and every plain status word (map preview, cluster rows). */
export function statusTone(status: ReportStatus, th: Theme): Tone {
  switch (status) {
    case "resolved":
      return { fg: th.colors.success, bg: th.colors.fill }
    case "in_progress":
    case "acknowledged":
      return { fg: th.colors.warning, bg: th.colors.fill }
    case "rejected":
      return { fg: th.colors.danger, bg: th.colors.dangerWash }
    case "submitted":
    case "published":
    case "held":
    default:
      return { fg: th.colors.text2, bg: th.colors.fill }
  }
}

export function StatusBadge({ status, large = false }: { status: ReportStatus; large?: boolean }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const tone = statusTone(status, th)
  return (
    <View style={[styles.badge, large ? styles.badgeLarge : null, { backgroundColor: tone.bg }]}>
      <View style={[styles.dot, { backgroundColor: tone.fg }]} />
      <Text variant="caption" color={tone.fg} style={styles.label}>
        {citizenStatusLabel(t, status)}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space["1"],
    borderRadius: t.radius.pill,
  },
  badgeLarge: {
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["1"],
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: t.radius.pill,
    marginRight: t.space["1"],
  },
  label: {
    fontFamily: t.fontFamily.bodySemiBold,
  },
}))
