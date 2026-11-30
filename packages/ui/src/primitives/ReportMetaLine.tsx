import React from "react"
import { View } from "react-native"
import { type ReportStatus } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { citizenStatusLabel } from "./reportTimelineLabels"
import { StatusBadge, statusTone } from "./StatusBadge"

export interface ReportMetaLineProps {
  status: ReportStatus | null
  /** The report's kind, already localized through `reportKindLabelKey`. */
  kind: string
  when?: string | null
  /**
   * The status as main's pill (the default, in every list, embed, preview and the detail header), or as a
   * word in its colour where the line is a one-line toolbar subtitle with no room for a pill.
   */
  statusStyle?: "pill" | "word"
}

/**
 * The one report info line, in the one order every face uses (DECISIONS.md): status, kind, age. The status
 * leads as the shared status pill, so a report reads with the same signal in every list.
 */
export function ReportMetaLine({ status, kind, when, statusStyle = "pill" }: ReportMetaLineProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const rest = [kind, when].filter((part): part is string => !!part).join(" · ")
  if (statusStyle === "word") {
    return (
      <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
        {status ? (
          <Text variant="footnoteStrong" color={statusTone(status, th).fg}>
            {citizenStatusLabel(t, status)}
          </Text>
        ) : null}
        {status && rest ? " · " : null}
        {rest}
      </Text>
    )
  }
  return (
    <View style={styles.line}>
      {status ? <StatusBadge status={status} /> : null}
      {rest ? (
        <Text variant="footnote" color={th.colors.text2} numberOfLines={1} style={styles.rest}>
          {rest}
        </Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    minWidth: 0,
    marginVertical: t.space.hair,
  },
  rest: {
    flexShrink: 1,
    minWidth: 0,
  },
}))
