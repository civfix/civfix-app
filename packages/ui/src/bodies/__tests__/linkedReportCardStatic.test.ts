import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const row = readFileSync(new URL("../ReportRow.tsx", import.meta.url), "utf8")
const card = readFileSync(new URL("../LinkedReportCard.tsx", import.meta.url), "utf8")

describe("a LinkedReportCard with nothing to press", () => {
  it("renders the shared report row, which draws a plain View when it has no press handler", () => {
    expect(card).toContain("<ReportRowView")
    const staticBranch = /if \(!press\) \{\s*return \(\s*<View[\s\S]*?<\/View>\s*\)/.exec(row)?.[0] ?? ""
    expect(staticBranch).toContain("{body}")
    expect(staticBranch).not.toContain("accessibilityRole")
  })
})
