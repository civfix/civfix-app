import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import type { ReportDTO } from "@civfix/contract"
import { ReportStatusSchema } from "@civfix/contract"
import {
  firstReportPhoto,
  groupReportsByState,
  myReportsEntries,
  myReportsShown,
  reportThumbUrl,
} from "../reportsListModel"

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

describe("Your reports entries", () => {
  const r = (id: string, status: ReportDTO["status"], title: string | null = null) =>
    report({ id, status, title, category: "trash" })
  const outline = (entries: ReturnType<typeof myReportsEntries>) =>
    entries.map((e) => (e.kind === "header" ? `${e.group}:${e.count}` : e.id))
  const kindLabel = () => "Dump"
  // 25 reports, newest first, across two pages of 20: the second page holds two more open ones.
  const page1 = Array.from({ length: 20 }, (_, i) => r(`a${i}`, i < 3 ? "published" : "resolved"))
  const page2 = [
    r("b0", "in_progress"),
    r("b1", "acknowledged"),
    ...["b2", "b3", "b4"].map((id) => r(id, "rejected")),
  ]
  const loaded = [...page1, ...page2]

  it("draws nothing while pages are still loading", () => {
    expect(myReportsEntries({ reports: page1, load: "loading", query: "", kindLabel })).toEqual([])
  })

  it("groups the complete list with true totals, later pages' open reports under Open", () => {
    const entries = myReportsEntries({ reports: loaded, load: "complete", query: "", kindLabel })
    const headers = entries.flatMap((e) => (e.kind === "header" ? [`${e.group}:${e.count}`] : []))
    expect(headers).toEqual(["open:5", "closed:20"])
    expect(outline(entries).slice(0, 6)).toEqual(["open:5", "a0", "a1", "a2", "b0", "b1"])
  })

  it("keeps the last complete list on screen while a refetch loads a later page", () => {
    const shown = myReportsShown({ load: "loading", reports: page1, lastComplete: loaded })
    expect(shown).toEqual({ load: "complete", reports: loaded })
    const headers = myReportsEntries({ ...shown, query: "", kindLabel }).flatMap((e) =>
      e.kind === "header" ? [`${e.group}:${e.count}`] : [],
    )
    expect(headers).toEqual(["open:5", "closed:20"])
  })

  it("shows what it loaded when it has never been complete, or is complete or capped now", () => {
    expect(myReportsShown({ load: "loading", reports: page1, lastComplete: null })).toEqual({
      load: "loading",
      reports: page1,
    })
    expect(myReportsShown({ load: "complete", reports: loaded, lastComplete: page1 })).toEqual({
      load: "complete",
      reports: loaded,
    })
    expect(myReportsShown({ load: "capped", reports: loaded, lastComplete: page1 })).toEqual({
      load: "capped",
      reports: loaded,
    })
  })

  it("falls back to the plain newest-first list, with no headers, when it stopped short", () => {
    const entries = myReportsEntries({ reports: loaded, load: "capped", query: "", kindLabel })
    expect(entries.every((e) => e.kind === "report")).toBe(true)
    expect(outline(entries)).toEqual(loaded.map((x) => x.id))
  })

  it("filters by title, kind and address in both shapes", () => {
    const reports = [r("x", "published", "Broken swing"), r("y", "resolved", "Sofa")]
    expect(
      outline(myReportsEntries({ reports, load: "complete", query: "swing", kindLabel })),
    ).toEqual(["open:1", "x"])
    expect(
      outline(myReportsEntries({ reports, load: "capped", query: "SOFA", kindLabel })),
    ).toEqual(["y"])
    expect(
      outline(myReportsEntries({ reports, load: "capped", query: "dump", kindLabel })),
    ).toEqual(["x", "y"])
    expect(myReportsEntries({ reports, load: "complete", query: "graffiti", kindLabel })).toEqual(
      [],
    )
  })

  it("groups a report still in moderation as open and only resolved or rejected as closed", () => {
    const entries = groupReportsByState(
      ReportStatusSchema.options.map((status) => r(status, status)),
    )
    expect(outline(entries)).toEqual([
      "open:5",
      "submitted",
      "held",
      "published",
      "acknowledged",
      "in_progress",
      "closed:2",
      "resolved",
      "rejected",
    ])
  })
})
