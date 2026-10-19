import { describe, expect, it } from "vitest"
import { REPORT_TYPE_TO_CATEGORY, ReportCategorySchema } from "@civfix/contract"
import en from "../../i18n/locales/en/enums.json"
import { REPORT_TYPE_FOR_CATEGORY, reportKindLabelKey } from "../categoryLabel"

describe("one name per report category, the one the report flow files under", () => {
  it("gives every category exactly one flow type, the contract's own inverse", () => {
    for (const category of ReportCategorySchema.options) {
      const type = REPORT_TYPE_FOR_CATEGORY[category]
      expect(type, category).toBeDefined()
      expect(REPORT_TYPE_TO_CATEGORY[type]).toBe(category)
    }
  })

  it("reads the label from the flow's reportType keys, preferring the report's own type", () => {
    expect(reportKindLabelKey("recycling")).toBe("enums:reportType.vegetation")
    expect(reportKindLabelKey("trash", "dump")).toBe("enums:reportType.dump")
    for (const category of ReportCategorySchema.options) {
      const key = reportKindLabelKey(category).replace("enums:reportType.", "")
      expect((en.reportType as Record<string, string>)[key], category).toBeTruthy()
    }
  })
})
