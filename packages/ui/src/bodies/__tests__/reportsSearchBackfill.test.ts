import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import * as model from "../reportsListModel"

const body = readFileSync(new URL("../ReportsBody.tsx", import.meta.url), "utf8")
const field = readFileSync(new URL("../../primitives/ListSearchField.tsx", import.meta.url), "utf8")
const MAX = model.MY_REPORTS_MAX_PAGES

describe("your reports loads every page it can before it groups", () => {
  const partway = { pagesLoaded: 1, hasNextPage: true, fetchNextPageFailed: false }

  it("keeps loading while pages remain under the bound", () => {
    expect(model.myReportsLoad(partway)).toBe("loading")
    expect(model.myReportsLoad({ ...partway, pagesLoaded: MAX - 1 })).toBe("loading")
  })

  it("is complete once the last page is in", () => {
    expect(model.myReportsLoad({ ...partway, hasNextPage: false })).toBe("complete")
    expect(model.myReportsLoad({ ...partway, pagesLoaded: MAX, hasNextPage: false })).toBe(
      "complete",
    )
  })

  it("stops short at the bound, after a failed page, and stays short once scrolled past the bound", () => {
    expect(MAX).toBe(10)
    expect(model.myReportsLoad({ ...partway, pagesLoaded: MAX })).toBe("capped")
    expect(model.myReportsLoad({ ...partway, fetchNextPageFailed: true })).toBe("capped")
    expect(model.myReportsLoad({ ...partway, pagesLoaded: MAX + 1, hasNextPage: false })).toBe(
      "capped",
    )
  })

  it("drives fetchNextPage from the load state and names a partial search", () => {
    expect(body).toMatch(
      /useEffect\(\(\) => \{\s*if \(shape === "loading" && !fetching\) void fetchNextPage\(\)\s*\}, \[shape, fetching, fetchNextPage\]\)/,
    )
    expect(body).toContain('t("search.partial", { count: all.length })')
  })
})

describe("the search clear button", () => {
  it("is a 44 point target around the 22 point visual on web, where hitSlop is dropped", () => {
    expect(body).toContain('clearA11yLabel={t("search.clear_a11y")}')
    expect(body).not.toContain('clearTarget="slop"')
    expect(field).toContain('clearTarget = "box"')
    const clear =
      /accessibilityLabel=\{clearA11yLabel\}[\s\S]*?<\/Pressable>/.exec(field)?.[0] ?? ""
    expect(clear).not.toContain("hitSlop")
    expect(clear).toContain("style={styles.clearTarget}")
    expect(field).toMatch(/clearTarget: \{\s*width: MIN_TOUCH_TARGET,\s*height: MIN_TOUCH_TARGET,/)
  })
})
