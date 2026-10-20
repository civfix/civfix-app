/**
 * The timeline model imports the theme (react-native), which this package's node vitest cannot load, so
 * its rules are pinned by source, the house pattern for RN-bound modules.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const model = readFileSync(new URL("../timelineModel.ts", import.meta.url), "utf8").replace(/\s+/g, " ")
const row = readFileSync(new URL("../TimelineRow.tsx", import.meta.url), "utf8").replace(/\s+/g, " ")

describe("the report's update history", () => {
  it("explains the wait for the city only while the report still waits", () => {
    expect(model).toContain('const WAITING_FOR_CITY: ReadonlySet<ReportStatus> = new Set(["submitted", "published"])')
    expect(model).toContain('text: waiting ? citizenStatusLabel(t, "published") : t("timeline.pending_past")')
    expect(model).toContain('...(waiting ? { detail: t("timeline.pending_note") } : {})')
  })

  it("explains a held report by its review, not by city routing", () => {
    expect(model).toContain('} else if (report.status === "held") {')
    expect(model).toContain('detail: t("timeline.held_note")')
  })

  it("drops the server's automatic status notes and keeps an operator's own", () => {
    expect(model).toContain('return !!note && (/^Status set to /.test(note) || note === "Report removed")')
    expect(model).toContain("const note = isAutoStatusNote(entry.note) ? undefined : (entry.note ?? undefined)")
  })

  it("colours each status entry by its own status, so a status has one colour everywhere", () => {
    expect(row).toContain("node.status ? statusTone(node.status, th).fg : nodeColor(node.kind, th.scheme)")
  })
})

describe("an owner is never offered moderation of their own report", () => {
  const menu = readFileSync(new URL("../useReportTitleMenu.ts", import.meta.url), "utf8").replace(/\s+/g, " ")
  const gallery = readFileSync(new URL("../ReportGallery.tsx", import.meta.url), "utf8")

  it("puts Flag only in a non-owner's menu and the photo flag only on others' photos", () => {
    expect(menu).toMatch(/\.\.\.\(report\.mine \? \[ \{ key: report\.visibility === "hidden" \? "relist" : "unlist",[\s\S]*?\] : \[ \{ key: "report",/)
    expect(gallery).toContain('{active.kind === "image" && !report.mine ? (')
  })
})
