import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

const hook = read("../useWeekLabel.ts")
const weeklyCharts = ["../analytics/AllEventsMode.tsx", "../analytics/SignupsSection.tsx"]

describe("every weekly analytics axis shares the one formatter", () => {
  it("builds the weekly axis labels from weekDayLabel, not a local Intl formatter", () => {
    expect(hook).toContain('import { weekDayLabel } from "@civfix/contract/host"')
    expect(hook).toContain("weekDayLabel(locale)")
    expect(hook).not.toContain("new Intl.DateTimeFormat")
    for (const file of weeklyCharts) {
      const src = read(file)
      expect(src, file).toContain('import { useWeekLabel } from "../useWeekLabel"')
      expect(src, file).toContain("useWeekLabel()")
      expect(src, file).toContain("weeklyXLabels(daily, weekLabel)")
      expect(src, file).not.toContain("new Intl.DateTimeFormat")
    }
  })
})
