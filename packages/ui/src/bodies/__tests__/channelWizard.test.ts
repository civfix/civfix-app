import { describe, expect, it } from "vitest"
import { canCreateChannel, CHANNEL_DEFAULT_VISIBILITY } from "../channelWizard"

describe("canCreateChannel (the one-page Create gate)", () => {
  it("is disabled on a blank / whitespace-only name", () => {
    expect(canCreateChannel("")).toBe(false)
    expect(canCreateChannel("   ")).toBe(false)
  })

  it("enables on any non-blank name within the cap, with no subscribers at all", () => {
    expect(canCreateChannel("Neighborhood alerts")).toBe(true)
    expect(canCreateChannel("  padded  ")).toBe(true)
  })

  it("is disabled when the trimmed name exceeds the contract cap", () => {
    expect(canCreateChannel("x".repeat(81))).toBe(false)
  })
})

describe("visibility", () => {
  it("defaults to private, so Create is never blocked by the choice", () => {
    expect(CHANNEL_DEFAULT_VISIBILITY).toBe("private")
  })
})
