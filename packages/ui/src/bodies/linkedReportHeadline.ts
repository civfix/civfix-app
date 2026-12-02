/**
 * The picker identifies one report among several, so its headline is `"<kind>: <reference>"`. The feed shows
 * the title instead, because a `LinkedReportRef` carries no `referenceCode` and would print the raw uuid.
 */

export type LinkedReportHeadline = "reference" | "title"

/** The list-layout headline; a blank title falls back to the report's kind, so a row is never empty. */
export function linkedReportHeadline(
  report: {
    id: string
    title?: string | null | undefined
    referenceCode?: string | null | undefined
  },
  headline: LinkedReportHeadline,
  kindLabel: string,
): string {
  if (headline === "title") return report.title?.trim() || kindLabel
  return `${kindLabel}: ${report.referenceCode?.trim() || report.id}`
}
