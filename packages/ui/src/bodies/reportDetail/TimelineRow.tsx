import React, { useState } from "react"
import { View, Pressable } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps, MIN_TOUCH_TARGET } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { nodeColor } from "../../primitives/reportTimelineLabels"
import { statusTone } from "../../primitives/StatusBadge"
import { useT } from "../../i18n"
import type { TimelineNode } from "./timelineModel"

const DOT = 10

/**
 * One update in the report's record: a small dot in the update's colour on a thin rail, what happened,
 * then when. The dot carries the colour so the text stays in the reading inks.
 */
export function TimelineRow({ node, last }: { node: TimelineNode; last: boolean }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const [open, setOpen] = useState(false)
  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={[styles.dot, { backgroundColor: node.status ? statusTone(node.status, th).fg : nodeColor(node.kind, th.scheme) }]} />
        {!last ? <View style={styles.line} /> : null}
      </View>
      <View style={[styles.body, last ? null : styles.bodyGap]}>
        <Text variant="headline">{node.text}</Text>
        {node.detail ? <Text variant="footnote" color={th.colors.text2}>{node.detail}</Text> : null}
        <Text variant="footnote" color={th.colors.text3}>{node.when}</Text>
        {node.body ? (
          <>
            <Pressable
              onPress={() => setOpen((o) => !o)}
              accessibilityRole="button"
              accessibilityLabel={open ? t("timeline.hide_full_message_a11y") : t("timeline.show_full_message_a11y")}
              accessibilityState={{ expanded: open }}
              {...focusRingProps}
              style={styles.toggle}
            >
              <Icon icon={iconMap[open ? "ChevronUp" : "ChevronDown"]} size="sm" color={th.colors.text2} />
              <Text variant="footnoteStrong" color={th.colors.text2}>
                {open ? t("timeline.hide_message") : t("timeline.show_full_message")}
              </Text>
            </Pressable>
            {open ? <Text variant="footnote" style={styles.reply}>{node.body}</Text> : null}
          </>
        ) : null}
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    gap: t.space["3"],
  },
  rail: {
    width: DOT,
    alignItems: "center",
    paddingTop: t.space["1"] + t.space.hair,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: t.radius.pill,
  },
  line: {
    flex: 1,
    width: 2,
    marginTop: t.space["1"],
    backgroundColor: t.colors.separator,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  bodyGap: {
    paddingBottom: t.space["4"],
  },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: t.space["1"],
    minHeight: MIN_TOUCH_TARGET,
  },
  reply: {
    color: t.colors.text2,
    backgroundColor: t.colors.fill,
    borderRadius: t.radius.sm,
    padding: t.space["3"],
  },
}))
