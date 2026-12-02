import { View } from "react-native"
import type { TFunction } from "i18next"
import type { ReportStatus } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { citizenStatusLabel } from "./reportTimelineLabels"
import { StatusBadge } from "./StatusBadge"
import { reportStatusWordInk } from "./reportStatusInk"

export interface ReportMetaLineProps {
  status: ReportStatus | null
  /** The report's kind, already localized through `reportKindLabelKey`. */
  kind: string
  when?: string | null | undefined
  /**
   * The status as the shared pill (lists, previews), or as a word in its tone where the line is a one-line
   * header subtitle with no room for a pill.
   */
  statusStyle?: "pill" | "word" | undefined
}

/** The line as one phrase for a label that stands in for it; `t` is bound to `report-detail`. */
export function reportMetaSpoken(
  t: TFunction,
  { status, kind, when }: Pick<ReportMetaLineProps, "status" | "kind" | "when">,
): string {
  return [status ? citizenStatusLabel(t, status) : null, kind, when]
    .filter((part): part is string => !!part)
    .join(", ")
}

/**
 * The one report info line, in one order everywhere a report is listed or previewed: status, kind, age, so
 * a report reads with the same signal in every list.
 */
export function ReportMetaLine({ status, kind, when, statusStyle = "pill" }: ReportMetaLineProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const rest = [kind, when].filter((part): part is string => !!part).join(" · ")
  if (statusStyle === "word") {
    return (
      <Text variant="label" color={th.colors.textMuted} numberOfLines={1} style={styles.regular}>
        {status ? (
          <Text
            variant="label"
            color={reportStatusWordInk(status, th.colors)}
            style={styles.strong}
          >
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
        <Text
          variant="label"
          color={th.colors.textMuted}
          numberOfLines={1}
          style={[styles.regular, styles.rest]}
        >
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
    marginVertical: 2,
  },
  regular: {
    fontFamily: t.fontFamily.bodyRegular,
  },
  strong: {
    fontFamily: t.fontFamily.bodySemiBold,
  },
  rest: {
    flexShrink: 1,
    minWidth: 0,
  },
}))
