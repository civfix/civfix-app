import React, { useCallback } from "react"
import type { ReportDTO } from "@civfix/contract"
import { iconMap } from "../../typography"
import { Button } from "../../primitives"
import { useResolveReport } from "../../data"
import { useT } from "../../i18n"

/** The reporter's one action on their own report: resolve it, or reopen it once resolved. */
export function ResolveButton({ report }: { report: ReportDTO }) {
  const { t } = useT("report-detail")
  const resolve = useResolveReport(report.id)
  const isResolved = report.status === "resolved"
  const onPress = useCallback(() => {
    resolve.mutate(!isResolved)
  }, [resolve, isResolved])

  return (
    <Button
      label={isResolved ? t("actions.reopen") : t("actions.mark_resolved")}
      accessibilityLabel={isResolved ? t("actions.reopen_a11y") : t("actions.mark_resolved_a11y")}
      icon={isResolved ? iconMap.RefreshCw : iconMap.CheckCircle2}
      variant="secondary"
      loading={resolve.isPending}
      onPress={onPress}
    />
  )
}
