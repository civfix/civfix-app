import { REPORT_TYPE_TO_CATEGORY, type ReportCategory, type ReportType } from "@civfix/contract"

/**
 * The flow's report types map one-to-one onto the canonical categories, so the type a person picks when
 * filing is the one name a category has everywhere else (map legend, preview, rows). Built from the
 * contract's own table so the two cannot drift.
 */
export const REPORT_TYPE_FOR_CATEGORY = Object.fromEntries(
  (Object.entries(REPORT_TYPE_TO_CATEGORY) as [ReportType, ReportCategory][]).map(([type, category]) => [
    category,
    type,
  ]),
) as Record<ReportCategory, ReportType>

/** The en catalog key for a report's kind: its own type when it has one, else its category's type. */
export function reportKindLabelKey(category: ReportCategory, type?: ReportType | null): string {
  return `enums:reportType.${type ?? REPORT_TYPE_FOR_CATEGORY[category]}`
}
