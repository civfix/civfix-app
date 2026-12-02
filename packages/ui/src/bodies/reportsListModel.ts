import { OPEN_REPORT_STATUSES, type MediaDTO, type ReportDTO } from "@civfix/contract"

/**
 * `kindLabel` arrives already localized (the name the row shows) rather than from the English contract
 * labels, so a reader of any catalog can search the kind they see.
 */
export function matchesReportQuery(
  report: { title?: string | null | undefined; addr?: string | null | undefined },
  kindLabel: string,
  query: string,
): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    (report.title ?? "").toLowerCase().includes(q) ||
    kindLabel.toLowerCase().includes(q) ||
    (report.addr ?? "").toLowerCase().includes(q)
  )
}

/**
 * How many `/me/reports` pages Your reports loads on its own. The endpoint has no status filter, so the
 * open and closed counts are only true once every page is in; past this bound the list stops grouping.
 */
export const MY_REPORTS_MAX_PAGES = 10

export type MyReportsLoad = "loading" | "complete" | "capped"

/**
 * `loading` while the screen is still pulling pages in, `complete` once it holds every report, `capped`
 * when it stopped short (the bound, or a failed page) and shows what it has as a plain list.
 */
export function myReportsLoad(input: {
  pagesLoaded: number
  hasNextPage: boolean
  fetchNextPageFailed: boolean
}): MyReportsLoad {
  // Scrolling past the bound loads more by hand; reaching the end that way must not regroup the list.
  if (input.pagesLoaded > MY_REPORTS_MAX_PAGES) return "capped"
  if (!input.hasNextPage) return "complete"
  if (input.fetchNextPageFailed || input.pagesLoaded >= MY_REPORTS_MAX_PAGES) return "capped"
  return "loading"
}

/**
 * A refetch can turn a complete list back into `loading`: a report filed since pushes one more onto a later
 * page. Once the list has been complete, it keeps the last complete set on screen while that page loads
 * instead of dropping back to the skeleton.
 */
export function myReportsShown(input: {
  load: MyReportsLoad
  reports: readonly ReportDTO[]
  lastComplete: readonly ReportDTO[] | null
}): { load: MyReportsLoad; reports: readonly ReportDTO[] } {
  if (input.load === "loading" && input.lastComplete) {
    return { load: "complete", reports: input.lastComplete }
  }
  return { load: input.load, reports: input.reports }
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

// The contract's open set is what still takes votes in public; a report still in moderation is one its
// reporter is waiting on too, so it groups as open here.
const AWAITING_REPORTER: ReadonlySet<ReportDTO["status"]> = new Set([
  ...OPEN_REPORT_STATUSES,
  "submitted",
  "held",
])

function isClosedReport(report: Pick<ReportDTO, "status">): boolean {
  return !AWAITING_REPORTER.has(report.status)
}

/**
 * The list grouped by what the reporter still waits on: open reports first, then the closed ones, each in
 * the order the list arrived in. A closed row keeps its status pill: the green Resolved is the good news.
 */
export function groupReportsByState(reports: readonly ReportDTO[]): ReportListEntry[] {
  const open = reports.filter((r) => !isClosedReport(r))
  const closed = reports.filter(isClosedReport)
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

/**
 * What Your reports draws: nothing while it is still loading, the grouped list once it holds every report
 * (so each header's count is the true total), and the plain newest-first list when it stopped short.
 */
export function myReportsEntries(input: {
  reports: readonly ReportDTO[]
  load: MyReportsLoad
  query: string
  kindLabel: (report: ReportDTO) => string
}): ReportListEntry[] {
  if (input.load === "loading") return []
  const shown = input.query.trim()
    ? input.reports.filter((r) => matchesReportQuery(r, input.kindLabel(r), input.query))
    : input.reports
  if (input.load === "complete") return groupReportsByState(shown)
  return shown.map((report) => ({ kind: "report", id: report.id, report }))
}
