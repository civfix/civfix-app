import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"
import { cachedEmbedName, type ReportKindLabel } from "../hooks/chatEmbedNames"
import { queryKeys } from "../keys"

const kindLabel: ReportKindLabel = (report) => `kind:${report.category}/${report.type ?? "-"}`

describe("a linked report's spoken name", () => {
  it("is the report's title once the report is cached", () => {
    const client = new QueryClient()
    client.setQueryData(queryKeys.report("r1"), { title: " Sofa ", category: "trash", type: null })
    expect(cachedEmbedName(client, { kind: "report", id: "r1" }, kindLabel)).toBe("Sofa")
  })

  it("falls back to the report's kind, as its card does, when the report has no title", () => {
    const client = new QueryClient()
    client.setQueryData(queryKeys.report("r1"), { title: "  ", category: "trash", type: null })
    client.setQueryData(queryKeys.report("r2"), {
      title: null,
      category: "hazard",
      type: "pothole",
    })
    expect(cachedEmbedName(client, { kind: "report", id: "r1" }, kindLabel)).toBe("kind:trash/-")
    expect(cachedEmbedName(client, { kind: "report", id: "r2" }, kindLabel)).toBe(
      "kind:hazard/pothole",
    )
  })

  it("is null until the report is cached", () => {
    expect(cachedEmbedName(new QueryClient(), { kind: "report", id: "r1" }, kindLabel)).toBeNull()
  })
})
