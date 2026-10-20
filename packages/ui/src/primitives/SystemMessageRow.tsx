import React from "react"
import { View } from "react-native"
import type { ChatMessageDTO, ReportStatus } from "@civfix/contract"
import type { TFunction } from "i18next"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useT } from "../i18n"
import { citizenStatusLabel, kindForStatus, NODE_GLYPH, nodeColor } from "./reportTimelineLabels"
import { visibilityKindOf, type TimelineVisibilityKind } from "./reportTimelineModel"

function systemRowLabel(
  t: TFunction,
  visibility: TimelineVisibilityKind | null,
  sys: ChatMessageDTO["system"] | null,
  status: ReportStatus,
): string {
  if (visibility === "hidden") return t("timeline.hidden_from_map")
  if (visibility === "unhidden") return t("timeline.shown_on_map_again")
  if (sys?.status) return citizenStatusLabel(t, status)
  return sys?.note ?? sys?.body ?? ""
}

export const SystemMessageRow = React.memo(function SystemMessageRow({ message }: { message: ChatMessageDTO }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const { t: tc } = useT("conversation")
  const sys = message.system ?? null
  const status = (sys?.status ?? "") as ReportStatus
  const visibility = visibilityKindOf(sys?.kind)
  const replyBody = sys?.kind === "reply" ? (sys.body ?? "").trim() : ""
  if (replyBody) {
    const replyColor = nodeColor("forwarded", th.scheme)
    return (
      <View style={styles.row} accessibilityRole="text">
        <View style={styles.reply}>
          <View style={styles.replyHead}>
            <Icon icon={iconMap[NODE_GLYPH.forwarded]} size="sm" color={replyColor} />
            <Text variant="captionStrong" style={[styles.text, { color: replyColor }]}>{t("timeline.reply_from_city")}</Text>
          </View>
          <Text variant="footnote" style={styles.replyBody}>{replyBody}</Text>
        </View>
      </View>
    )
  }
  const nodeKind = visibility ?? kindForStatus(status)
  const label = systemRowLabel(t, visibility, sys, status)
  const color = nodeColor(nodeKind, th.scheme)
  if (!label) return null
  // A status change says it is one in words ("Status: In progress"); a glyph beside it read as a message.
  const line = sys?.status && !visibility ? tc("system.status_line", { status: label }) : label
  return (
    <View style={styles.row} accessibilityRole="text">
      <View style={styles.pill}>
        <Text variant="captionStrong" style={[styles.text, { color }]} numberOfLines={2}>
          {line}
        </Text>
      </View>
    </View>
  )
})

const useStyles = makeThemedStyles((t) => ({
  row: { alignSelf: "center", marginVertical: t.space["2"], maxWidth: "88%" },
  // A status change is a line of type between messages, like a day break: glyph and words, no chip.
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  text: { color: t.colors.text, textAlign: "center" },
  reply: {
    gap: t.space["1"],
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
    borderRadius: t.radius.md,
    backgroundColor: t.colors.fill,
  },
  replyHead: { flexDirection: "row", alignItems: "center", gap: t.space["2"] },
  replyBody: { color: t.colors.text },
}))
