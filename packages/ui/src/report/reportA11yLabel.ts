import { useCallback } from "react"
import type { ReportStatus } from "@civfix/contract"
import { useT } from "../i18n"
import { citizenStatusLabel } from "../primitives/reportTimelineLabels"

export interface ReportA11yParts {
  title: string
  status: ReportStatus
  kind: string
  place?: string | null | undefined
}

/**
 * What a listed or previewed report says to a screen reader: what its face shows, in the face's order, with
 * the status worded as the pill words it.
 */
export function useReportA11yLabel(): (parts: ReportA11yParts) => string {
  const { t } = useT("report-row")
  const { t: tDetail } = useT("report-detail")
  return useCallback(
    ({ title, status, kind, place }: ReportA11yParts) => {
      const values = { title, status: citizenStatusLabel(tDetail, status), kind }
      const where = place?.trim()
      return where ? t("a11y.row_place", { ...values, place: where }) : t("a11y.row", values)
    },
    [t, tDetail],
  )
}
