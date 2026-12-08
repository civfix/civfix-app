import type { ReportCategory, ReportType } from "@civfix/contract"
import { reportKind } from "../helpers/report-kind"

export { REPORT_TYPE_FOR_CATEGORY } from "../helpers/report-kind"

/**
 * The catalog key that names a report, or a report category, wherever one is shown: always the flow's
 * `enums:reportType` label, never the coarse `enums:category` one, so a report has one name on every surface.
 */
export function reportKindLabelKey(category: ReportCategory, type?: ReportType | null): string {
  return `enums:reportType.${reportKind(category, type)}`
}
