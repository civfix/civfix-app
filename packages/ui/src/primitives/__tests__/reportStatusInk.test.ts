import { describe, expect, it } from "vitest"
import { ReportStatusSchema } from "@civfix/contract"
import { contrastRatio } from "@civfix/tokens/chip-contrast"
import { makeThemeColors } from "../../theme/schemes"
import { reportStatusWordInk } from "../reportStatusInk"

describe("a report status said as a word on the page", () => {
  for (const scheme of ["light", "dark"] as const) {
    const colors = makeThemeColors(scheme)
    for (const status of ReportStatusSchema.options) {
      it(`reads "${status}" at 4.5:1 on the ${scheme} ground and its pressed fill`, () => {
        const ink = reportStatusWordInk(status, colors)
        expect(contrastRatio(ink, colors.bg)).toBeGreaterThanOrEqual(4.5)
        expect(contrastRatio(ink, colors.bgAlt)).toBeGreaterThanOrEqual(4.5)
      })
    }
  }

  it("keeps a distinct hue for the done, moving and turned-down states", () => {
    const colors = makeThemeColors("light")
    const inks = new Set(
      (["resolved", "in_progress", "rejected", "published"] as const).map((s) =>
        reportStatusWordInk(s, colors),
      ),
    )
    expect(inks.size).toBe(4)
  })
})
