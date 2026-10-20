import { describe, expect, it } from "vitest"
import type { ReportDTO } from "@civfix/contract"
import { firstReportPhoto, groupReportsByState, reportThumbUrl } from "../reportsListModel"

type Media = ReportDTO["media"][number]
const media = (id: string, status: Media["status"], kind: Media["kind"] = "image"): Media =>
  ({ id, status, kind, url: `https://x/${id}` }) as Media

function report(over: Partial<ReportDTO> = {}): ReportDTO {
  return {
    id: "r1",
    mine: false,
    gov: false,
    createdAt: "2026-01-01T00:00:00Z",
    publishedAt: null,
    timeline: [],
    linkedEvents: [],
    media: [],
    mediaPending: 0,
    ...over,
  } as unknown as ReportDTO
}

describe("report list helpers", () => {
  it("picks the first ready image, never a video or an unready photo", () => {
    const r = report({ media: [media("v", "ready", "video"), media("p", "validating"), media("i", "ready")] })
    expect(firstReportPhoto(r)?.id).toBe("i")
    expect(firstReportPhoto(report())).toBeUndefined()
  })

  it("thumbs a row with the first ready photo's thumbnail, its full image without one, or nothing", () => {
    const thumbed = { ...media("i", "ready"), thumbUrl: "https://x/i-thumb" } as Media
    expect(reportThumbUrl(report({ media: [media("v", "ready", "video"), thumbed] }))).toBe("https://x/i-thumb")
    expect(reportThumbUrl(report({ media: [{ ...media("i", "ready"), thumbUrl: null } as Media] }))).toBe("https://x/i")
    expect(reportThumbUrl(report({ media: [media("p", "validating")] }))).toBeNull()
  })

})

describe("the list grouped by state", () => {
  const r = (id: string, status: ReportDTO["status"]) => ({ id, status }) as unknown as ReportDTO

  it("puts open reports under one header and closed ones under another, in their own order", () => {
    const entries = groupReportsByState([r("a", "resolved"), r("b", "in_progress"), r("c", "published")])
    expect(entries.map((e) => (e.kind === "header" ? `${e.group}:${e.count}` : e.id))).toEqual([
      "open:2",
      "b",
      "c",
      "closed:1",
      "a",
    ])
  })

  it("drops the status word only where the header already says it", () => {
    const entries = groupReportsByState([r("a", "resolved"), r("d", "rejected"), r("b", "in_progress")])
    const shown = Object.fromEntries(
      entries.flatMap((e) => (e.kind === "report" ? [[e.id, e.showStatus] as const] : [])),
    )
    expect(shown).toEqual({ b: true, a: false, d: true })
  })

  it("draws no header for an empty group", () => {
    expect(groupReportsByState([r("b", "published")]).filter((e) => e.kind === "header")).toHaveLength(1)
    expect(groupReportsByState([])).toEqual([])
  })
})
