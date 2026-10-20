import { describe, expect, it } from "vitest"

import { formatEventWhen } from "./event-when"

const STARTS_AT = "2026-09-12T17:00:00.000Z"
const ENDS_AT = "2026-09-12T19:30:00.000Z"

describe("signup page when line", () => {
  it("formats in the visitor's active locale, in the event's own zone", () => {
    const when = formatEventWhen(STARTS_AT, null, "America/New_York", "de")
    expect(when).toContain("Samstag")
    expect(when).toContain("13:00")
  })

  it("reads the range and names the zone", () => {
    const when = formatEventWhen(STARTS_AT, ENDS_AT, "America/Los_Angeles", "en-US")
    expect(when).toContain("Saturday, September 12 · ")
    expect(when).toMatch(/10:00\s?AM\s?–\s?12:30\s?PM PDT$/)
  })

  it("leaves out an unreadable start", () => {
    expect(formatEventWhen("nonsense", null, null, "en-US")).toBe("")
  })
})
