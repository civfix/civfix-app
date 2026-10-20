import { REPORT_CATEGORY_LABELS, type ReportCategory, type ReportDTO, type ReportType } from "@civfix/contract"

export interface ReportThreadFace {
  /** The report's own title, or its place when only the thread's title is known. */
  title: string
  category: ReportCategory | null
  type: ReportType | null
  thumbUrl: string | null
  /** True when the face came from the loaded report rather than from the thread's title. */
  fromReport: boolean
}

const CATEGORY_BY_LABEL = new Map<string, ReportCategory>(
  (Object.entries(REPORT_CATEGORY_LABELS) as [ReportCategory, string][]).map(([category, label]) => [label, category]),
)

/**
 * What an inbox row can say about a report chat until the thread itself carries the report (a contract change):
 * the report as the app last loaded it, when it is in the cache; otherwise the server's "Category - place" title
 * split back into its parts, so the row can draw the category's pin and the kind in today's words instead of the
 * retired category noun. Anything else is shown as it came.
 */
export function reportThreadFace(threadTitle: string, cached: ReportDTO | undefined): ReportThreadFace {
  if (cached) {
    const media = cached.media?.[0]
    return {
      title: cached.title?.trim() || threadTitle,
      category: cached.category,
      type: cached.type ?? null,
      thumbUrl: media?.thumbUrl ?? media?.url ?? null,
      fromReport: true,
    }
  }
  const split = /^(.+?) - (.+)$/.exec(threadTitle)
  const category = split ? CATEGORY_BY_LABEL.get(split[1] as string) ?? null : null
  return {
    title: category && split ? (split[2] as string) : threadTitle,
    category,
    type: null,
    thumbUrl: null,
    fromReport: false,
  }
}
