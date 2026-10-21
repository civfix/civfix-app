import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const SRC = strip(read("../ReportRow.tsx"))

describe("ReportRowView's onPress override", () => {
  it("is optional, so every existing caller keeps the nav push", () => {
    expect(SRC).toContain("onPress?: () => void")
  })

  it("REPLACES the nav push when provided instead of firing alongside it", () => {
    expect(SRC).toContain("const press = onPress ?? (lat != null && lng != null ? pushDetail : undefined)")
    expect(SRC).toMatch(
      /const pushDetail = useCallback\(\(\) => \{\s*if \(lat == null \|\| lng == null\) return\s*useNavStore\.getState\(\)\.push\(\{ kind: "pin", id, lat, lng \}\)\s*\}, \[id, lat, lng\]\)/,
    )
    expect(SRC).not.toMatch(/onPress\?\.\(\)[\s\S]{0,120}useNavStore/)
  })

  it("keeps exactly one Pressable press handler on the row", () => {
    expect(SRC.match(/onPress=\{/g)).toHaveLength(1)
    expect(SRC).toContain("onPress={press}")
  })

  it("is exported from the bodies barrel with its props type", () => {
    const barrel = read("../index.ts")
    expect(barrel).toContain('export { ReportRowView } from "./ReportRow"')
    expect(barrel).toContain('export type { ReportRowViewProps } from "./ReportRow"')
  })
})
