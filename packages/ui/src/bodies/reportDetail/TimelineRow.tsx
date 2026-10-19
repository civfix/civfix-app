import React, { useState } from "react"
import { View, Pressable } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { NODE_GLYPH, nodeColor } from "../../primitives/reportTimelineLabels"
import { useT } from "../../i18n"
import type { TimelineNode } from "./timelineModel"

export function TimelineRow({ node, last }: { node: TimelineNode; last: boolean }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const [open, setOpen] = useState(false)
  const color = nodeColor(node.kind, th.scheme)
  return (
    <View style={styles.tlRow}>
      <View style={styles.tlRail}>
        <View style={[styles.tlDot, { backgroundColor: color }]}>
          <Icon icon={iconMap[NODE_GLYPH[node.kind]]} size="sm" color={th.colors.onAction} />
        </View>
        {!last ? <View style={styles.tlLine} /> : null}
      </View>
      <View style={styles.tlBody}>
        <Text variant="caption" style={styles.tlWhen}>{node.when}</Text>
        <View style={styles.tlHeadRow}>
          <Text variant="headline" style={styles.tlHead}>{node.text}</Text>
          {node.pending ? (
            <Pressable
              onPress={() => setOpen((o) => !o)}
              accessibilityRole="button"
              accessibilityLabel={t("timeline.pending_a11y")}
              accessibilityState={{ expanded: open }}
              hitSlop={8}
              {...focusRingProps}
              style={styles.tlInfoBtn}
            >
              <Icon icon={iconMap.Info} size="sm" color={th.colors.text3} />
            </Pressable>
          ) : null}
        </View>
        {node.detail ? <Text variant="footnote" style={styles.tlDetail}>{node.detail}</Text> : null}
        {node.pending && open ? (
          <Text variant="caption" style={styles.tlNote}>{node.note ?? t("timeline.pending_note")}</Text>
        ) : null}
        {node.body ? (
          <>
            <Pressable
              onPress={() => setOpen((o) => !o)}
              accessibilityRole="button"
              accessibilityLabel={
                open ? t("timeline.hide_full_message_a11y") : t("timeline.show_full_message_a11y")
              }
              accessibilityState={{ expanded: open }}
              hitSlop={6}
              {...focusRingProps}
              style={styles.tlReplyToggle}
            >
              <Icon
                icon={iconMap[open ? "ChevronUp" : "ChevronDown"]}
                size="sm"
                color={th.colors.text3}
              />
              <Text variant="captionStrong" style={styles.tlReplyToggleText}>
                {open ? t("timeline.hide_message") : t("timeline.show_full_message")}
              </Text>
            </Pressable>
            {open ? <Text variant="footnote" style={styles.tlReplyBody}>{node.body}</Text> : null}
          </>
        ) : null}
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  tlRow: {
    flexDirection: "row",
  },
  tlRail: {
    width: 26,
    alignItems: "center",
  },
  tlDot: {
    width: 26,
    height: 26,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  tlLine: {
    flex: 1,
    width: 2,
    backgroundColor: t.colors.outline,
    marginVertical: t.space.hair,
    minHeight: 28,
  },
  tlBody: {
    flex: 1,
    paddingLeft: t.space["3"],
    paddingBottom: t.space["4"],
  },
  tlWhen: {
    color: t.colors.text3,
  },
  tlHeadRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginTop: t.space.hair,
  },
  tlHead: {
    flexShrink: 1,
    color: t.colors.text,
  },
  tlDetail: {
    color: t.colors.text2,
    marginTop: t.space["1"],
  },
  tlNote: {
    color: t.colors.text3,
    backgroundColor: t.colors.fill,
    borderRadius: t.radius.sm,
    padding: t.space["3"],
    marginTop: t.space["2"],
  },
  tlInfoBtn: {
    borderRadius: t.radius.pill,
  },
  tlReplyToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    marginTop: t.space["2"],
    alignSelf: "flex-start",
  },
  tlReplyToggleText: {
    color: t.colors.text3,
  },
  tlReplyBody: {
    color: t.colors.text2,
    backgroundColor: t.colors.fill,
    borderRadius: t.radius.sm,
    padding: t.space["3"],
    marginTop: t.space["2"],
  },
}))
