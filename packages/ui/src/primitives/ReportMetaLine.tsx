import React from "react"
import { type ReportStatus } from "@civfix/contract"
import { useTheme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { citizenStatusLabel } from "./reportTimelineLabels"
import { statusTone } from "./StatusBadge"

export interface ReportMetaLineProps {
  status: ReportStatus | null
  /** The report's kind, already localized through `reportKindLabelKey`. */
  kind: string
  when?: string | null
}

/**
 * The one report info line, in the one order every face uses (DECISIONS.md): status, kind, age. The status
 * is a word in its status colour, no pill and no dot, so the line reads as one sentence of facts.
 */
export function ReportMetaLine({ status, kind, when }: ReportMetaLineProps) {
  const th = useTheme()
  const { t } = useT("report-detail")
  const rest = [kind, when].filter((part): part is string => !!part).join(" · ")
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
