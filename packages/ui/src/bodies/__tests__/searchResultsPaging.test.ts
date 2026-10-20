import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const src = readFileSync(new URL("../search/SearchResults.tsx", import.meta.url), "utf8")

describe("search results report paging", () => {
  it("offers the next page of matching reports instead of silently stopping at the first", () => {
    expect(src).toContain("const loadMoreReports = reportSearch.fetchNextPage")
    expect(src).toContain('case "more-reports":')
    expect(src).toContain('t("results.load_more_reports")')
  })

  it("only offers more when the painted reports are the live query's, never the held previous ones", () => {
    expect(src).toContain("const showMoreReports = hits === live && reportSearch.hasNextPage")
    expect(src).toMatch(
      /searchResultRows\(\s*hits,\s*\{\s*show: showMoreReports,\s*loading: reportSearch\.isFetchingNextPage,\s*\},\s*rawQuery,\s*\)/,
    )
  })

  it("rebuilds the rows only when the painted hits, the paging flags or the query change, so mounted cells keep their items", () => {
    expect(src).toContain("const peopleHits = peopleSearch.data?.results ?? NO_PEOPLE")
    expect(src).toContain("[eventHits, reportHits, peopleHits],")
    expect(src).toContain("[hits, showMoreReports, reportSearch.isFetchingNextPage, rawQuery],")
    expect(src).toContain("keyExtractor={rowKey}")
  })

  it("never hands the press event to fetchNextPage", () => {
    expect(src).not.toContain("onPress={reportSearch.fetchNextPage}")
    expect(src).not.toContain("onPress={loadMoreReports}")
  })

  it("draws the pager as the shared Button, whose loading state blocks a double fetch and reads as busy", () => {
    const pager = src.slice(src.indexOf('case "more-reports":'), src.indexOf('case "person":'))
    expect(pager).toMatch(/<Button\b/)
    expect(pager).toContain("loading={item.loading}")
  })
})
