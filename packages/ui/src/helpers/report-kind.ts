import { REPORT_TYPE_TO_CATEGORY, type ReportCategory, type ReportType } from "@civfix/contract"

/**
 * The flow's report types map one-to-one onto the canonical categories, so the type a person picks when
 * filing is the one name a report has everywhere (lists, map legend, preview, detail, share cards). Built
 * from the contract's own table so the two cannot drift.
 */
export const REPORT_TYPE_FOR_CATEGORY = Object.fromEntries(
  (Object.entries(REPORT_TYPE_TO_CATEGORY) as [ReportType, ReportCategory][]).map(
    ([type, category]) => [category, type],
  ),
) as Record<ReportCategory, ReportType>

/** A report's kind: its own type when it has one, else its category's type. */
export function reportKind(category: ReportCategory, type?: ReportType | null): ReportType {
  return type ?? REPORT_TYPE_FOR_CATEGORY[category]
}
