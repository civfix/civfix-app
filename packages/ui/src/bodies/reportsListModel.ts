import type { MediaDTO, ReportDTO } from "@civfix/contract"

/**
 * `labels` arrive already localized (the strings the row and the map legend show) rather than from the
 * English REPORT_CATEGORY_LABELS map, so a reader of any catalog can search the category or kind they see.
 */
export function matchesReportQuery(
  report: { title?: string | null | undefined; addr?: string | null | undefined },
  labels: string | readonly string[],
  query: string,
): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const names = typeof labels === "string" ? [labels] : labels
  return (
    (report.title ?? "").toLowerCase().includes(q) ||
    names.some((label) => label.toLowerCase().includes(q)) ||
    (report.addr ?? "").toLowerCase().includes(q)
  )
}

/** How many `/me/reports` pages a search pulls in on its own before it stops and says so. */
export const SEARCH_BACKFILL_MAX_PAGES = 5

export type SearchBackfill = "off" | "fetch" | "busy" | "complete" | "partial"

/**
 * The search filters loaded pages only (the endpoint has no text query), so while a query is typed the
 * list keeps loading older pages up to a bound. Past the bound, or after a failed page, the result is
 * partial and the list says how many reports it searched.
 */
export function searchBackfill(input: {
  filtering: boolean
  pagesLoaded: number
  hasNextPage: boolean
  isFetchingNextPage: boolean
  fetchNextPageFailed: boolean
}): SearchBackfill {
  if (!input.filtering) return "off"
  if (!input.hasNextPage) return "complete"
  if (input.isFetchingNextPage) return "busy"
  if (input.fetchNextPageFailed || input.pagesLoaded >= SEARCH_BACKFILL_MAX_PAGES) return "partial"
  return "fetch"
}

export function firstReportPhoto(report: ReportDTO): MediaDTO | undefined {
  return report.media.find((m) => m.kind === "image" && m.status === "ready")
}

export function reportThumbUrl(report: ReportDTO): string | null {
  const photo = firstReportPhoto(report)
  return photo ? (photo.thumbUrl ?? photo.url) : null
}

export type ReportListEntry =
  | { kind: "header"; id: string; group: "open" | "closed"; count: number }
  | { kind: "report"; id: string; report: ReportDTO }

const CLOSED: ReadonlySet<ReportDTO["status"]> = new Set(["resolved", "rejected"])

/**
 * The list grouped by what the reporter still waits on: open reports first, then the closed ones, each in
 * the order the list arrived in. A closed row keeps its status pill: the green Resolved is the good news.
 */
export function groupReportsByState(reports: readonly ReportDTO[]): ReportListEntry[] {
  const open = reports.filter((r) => !CLOSED.has(r.status))
  const closed = reports.filter((r) => CLOSED.has(r.status))
  const entries: ReportListEntry[] = []
  if (open.length > 0) {
    entries.push({ kind: "header", id: "header-open", group: "open", count: open.length })
    for (const report of open) entries.push({ kind: "report", id: report.id, report })
  }
  if (closed.length > 0) {
    entries.push({ kind: "header", id: "header-closed", group: "closed", count: closed.length })
    for (const report of closed) entries.push({ kind: "report", id: report.id, report })
  }
  return entries
}
