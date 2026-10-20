import { describe, expect, it } from "vitest"
import type { ReportDTO } from "@civfix/contract"
import { reportThreadFace } from "../reportThreadFace"

describe("reportThreadFace", () => {
  it("uses the cached report's own title, category, type and photo", () => {
    const cached = {
      title: "Couch and moving boxes dumped at the alley entrance",
      category: "trash",
      type: "dump",
      media: [{ url: "https://x/full.jpg", thumbUrl: "https://x/thumb.jpg" }],
    } as unknown as ReportDTO
    expect(reportThreadFace("Trash - Alley off Echo Park Ave", cached)).toEqual({
      title: "Couch and moving boxes dumped at the alley entrance",
      category: "trash",
      type: "dump",
      thumbUrl: "https://x/thumb.jpg",
      fromReport: true,
    })
  })

  it("splits the server's 'Category - place' title back into the category and the place", () => {
    expect(reportThreadFace("Recycling - Effie St & Micheltorena St", undefined)).toEqual({
      title: "Effie St & Micheltorena St",
      category: "recycling",
      type: null,
      thumbUrl: null,
      fromReport: false,
    })
  })

  it("keeps a title it cannot read as it came", () => {
    expect(reportThreadFace("Report chat", undefined).title).toBe("Report chat")
    expect(reportThreadFace("Lake - crew", undefined)).toMatchObject({ title: "Lake - crew", category: null })
  })
})
