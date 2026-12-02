import { describe, expect, it } from "vitest"
import {
  groupSearchResults,
  searchGroupOrder,
  searchResultRows,
} from "../search/searchResultsModel"

const hits = (events: string[], reports: string[], people: string[]) => ({
  events: events.map((id) => ({ id })),
  reports: reports.map((id) => ({ id })),
  people: people.map((id) => ({ id })),
})

describe("searchResultRows", () => {
  it("lists each group as its header then its hits, in the grouped order", () => {
    const rows = searchResultRows(hits(["e1", "e2"], ["r1"], ["p1"]), {
      show: false,
      loading: false,
    })
    expect(rows.map((row) => row.key)).toEqual([
      "header:events",
      "event:e1",
      "event:e2",
      "header:reports",
      "report:r1",
      "header:people",
      "person:p1",
    ])
    const headers = rows.flatMap((row) => (row.kind === "header" ? [row.group] : []))
    expect(headers).toEqual(
      groupSearchResults(hits(["e1", "e2"], ["r1"], ["p1"])).map((group) => group.id),
    )
  })

  it("leads with people when the query is typed as a handle, in the rows and the groups alike", () => {
    const rows = searchResultRows(
      hits(["e1"], ["r1"], ["p1"]),
      { show: false, loading: false },
      "@rosa",
    )
    expect(rows.filter((row) => row.kind === "header").map((row) => row.key)).toEqual([
      "header:people",
      "header:events",
      "header:reports",
    ])
    expect(groupSearchResults(hits(["e1"], ["r1"], ["p1"]), "@rosa").map((g) => g.id)).toEqual([
      "people",
      "events",
      "reports",
    ])
    expect(searchGroupOrder("  @ro")).toEqual(["people", "events", "reports"])
    expect(searchGroupOrder("park")).toEqual(["events", "reports", "people"])
    expect(searchGroupOrder("rosa@example")).toEqual(["events", "reports", "people"])
  })

  it("marks only the first header and the last card of each group, so no gap runs into a header", () => {
    const rows = searchResultRows(hits(["e1", "e2"], ["r1", "r2"], ["p1"]), {
      show: false,
      loading: false,
    })
    expect(rows.flatMap((row) => (row.kind === "header" ? [[row.key, row.first]] : []))).toEqual([
      ["header:events", true],
      ["header:reports", false],
      ["header:people", false],
    ])
    expect(rows.flatMap((row) => ("last" in row ? [[row.key, row.last]] : []))).toEqual([
      ["event:e1", false],
      ["event:e2", true],
      ["report:r1", false],
      ["report:r2", true],
      ["person:p1", true],
    ])
  })

  it("keeps the last report's gap when the pager follows it", () => {
    const rows = searchResultRows(hits([], ["r1", "r2"], []), { show: true, loading: false })
    const last = rows.find((row) => row.key === "report:r2")
    expect(last && "last" in last ? last.last : null).toBe(false)
  })

  it("puts the report pager straight after the last report and carries its in-flight state", () => {
    const rows = searchResultRows(hits([], ["r1", "r2"], ["p1"]), { show: true, loading: true })
    const pager = rows.findIndex((row) => row.kind === "more-reports")
    expect(rows[pager - 1]?.key).toBe("report:r2")
    expect(rows[pager + 1]?.key).toBe("header:people")
    expect(rows[pager]).toEqual({ kind: "more-reports", key: "more:reports", loading: true })
  })

  it("offers no pager without reports, and none when the caller hides it", () => {
    expect(
      searchResultRows(hits(["e1"], [], []), { show: true, loading: false }).some(
        (row) => row.kind === "more-reports",
      ),
    ).toBe(false)
    expect(
      searchResultRows(hits([], ["r1"], []), { show: false, loading: false }).some(
        (row) => row.kind === "more-reports",
      ),
    ).toBe(false)
  })

  it("keeps keys unique when an event, a report and a person share an id", () => {
    const rows = searchResultRows(hits(["x"], ["x"], ["x"]), { show: true, loading: false })
    expect(new Set(rows.map((row) => row.key)).size).toBe(rows.length)
  })

  it("draws nothing for no hits", () => {
    expect(searchResultRows(hits([], [], []), { show: true, loading: false })).toEqual([])
  })
})
