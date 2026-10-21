import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const listRow = strip(read("../ListRow.tsx"))
const settings = strip(read("../../bodies/SettingsBody.tsx"))

describe("a destructive settings row", () => {
  it("colours its label with the danger role, never the brand accent", () => {
    expect(listRow).toMatch(/<Text\s+variant=\{setting \? "body" : "headline"\}\s+color=\{destructive \? t\.colors\.danger : undefined\}/)
    expect(listRow).not.toMatch(/t\.colors\.(action|brand)/)
  })

  it("is how Settings draws Delete account, with no chevron, since the row opens a confirm and not a screen", () => {
    const row = /<ListRow\s+variant="setting"\s+title=\{t\("delete_account"\)\}[\s\S]*?\/>/.exec(settings)?.[0] ?? ""
    expect(row, "the Delete account row must still be findable").not.toBe("")
    expect(row).toContain("destructive")
    expect(row).not.toContain("chevron")
  })
})
