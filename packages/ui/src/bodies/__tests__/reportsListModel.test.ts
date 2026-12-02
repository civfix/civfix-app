import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import type { ReportDTO } from "@civfix/contract"
import { firstReportPhoto, groupReportsByState, reportThumbUrl } from "../reportsListModel"

type Media = ReportDTO["media"][number]
const media = (id: string, status: Media["status"], kind: Media["kind"] = "image"): Media => ({
  id,
  status,
  kind,
  url: `https://x/${id}`,
})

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
    const r = report({
      media: [media("v", "ready", "video"), media("p", "validating"), media("i", "ready")],
    })
    expect(firstReportPhoto(r)?.id).toBe("i")
    expect(firstReportPhoto(report())).toBeUndefined()
  })

  it("thumbs a row with the first ready photo's thumbnail, its full image without one, or nothing", () => {
    const thumbed = { ...media("i", "ready"), thumbUrl: "https://x/i-thumb" } as Media
    expect(reportThumbUrl(report({ media: [media("v", "ready", "video"), thumbed] }))).toBe(
      "https://x/i-thumb",
    )
    expect(reportThumbUrl(report({ media: [{ ...media("i", "ready"), thumbUrl: null }] }))).toBe(
      "https://x/i",
    )
    expect(reportThumbUrl(report({ media: [media("p", "validating")] }))).toBeNull()
  })
})

describe("the list grouped by state", () => {
  const r = (id: string, status: ReportDTO["status"]) => report({ id, status })
  const outline = (entries: ReturnType<typeof groupReportsByState>) =>
    entries.map((e) => (e.kind === "header" ? `${e.group}:${e.count}` : e.id))

  it("puts open reports under one header and closed ones under another, each in its own order", () => {
    const entries = groupReportsByState([
      r("a", "resolved"),
      r("b", "in_progress"),
      r("c", "published"),
      r("d", "rejected"),
    ])
    expect(outline(entries)).toEqual(["open:2", "b", "c", "closed:2", "a", "d"])
  })

  it("keeps every report's status, closed ones included, and the row reads it", () => {
    const entries = groupReportsByState([
      r("a", "resolved"),
      r("d", "rejected"),
      r("b", "in_progress"),
    ])
    const statuses = entries.flatMap((e) =>
      e.kind === "report" ? [[e.id, e.report.status] as const] : [],
    )
    expect(Object.fromEntries(statuses)).toEqual({ b: "in_progress", a: "resolved", d: "rejected" })
    const body = readFileSync(new URL("../ReportsBody.tsx", import.meta.url), "utf8")
    expect(body).toContain("status={report.status}")
  })

  it("draws no header for an empty group, and nothing for an empty list", () => {
    expect(outline(groupReportsByState([r("b", "published")]))).toEqual(["open:1", "b"])
    expect(outline(groupReportsByState([r("a", "resolved")]))).toEqual(["closed:1", "a"])
    expect(groupReportsByState([])).toEqual([])
  })

  it("keys each header apart from any report id", () => {
    const ids = groupReportsByState([r("open", "published"), r("closed", "resolved")]).map(
      (e) => e.id,
    )
    expect(new Set(ids).size).toBe(ids.length)
  })
})
