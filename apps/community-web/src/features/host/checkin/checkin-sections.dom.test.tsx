import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import type { CheckinResultDTO } from "@civfix/contract"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return makeI18nMock()
})

import { ScanResultCard } from "./checkin-sections"

afterEach(() => {
  cleanup()
})

function scan(outcome: CheckinResultDTO["outcome"], firstTime: boolean): CheckinResultDTO {
  return { outcome, firstTime } as CheckinResultDTO
}

describe("ScanResultCard", () => {
  // The result is a line of type under the form (no tinted card): the outcome in its tone, then who it was.
  it("says a repeat scan the server reports as checked in is checked in, in moss", () => {
    render(<ScanResultCard result={scan("checked_in", false)} />)
    const line = screen.getByRole("status")
    expect(line.textContent).toContain("result.checked_in_title")
    expect(line.querySelector("p")?.className).toContain("text-console-moss-strong")
    expect(line.className).not.toMatch(/bg-console-/)
  })

  it.each([
    ["checked_in", "text-console-moss-strong"],
    ["already", "text-console-ink"],
    ["waitlisted", "text-console-sun-strong"],
    ["cancelled", "text-console-bloom-strong"],
    ["no_show", "text-console-bloom-strong"],
    ["wrong_event", "text-console-bloom-strong"],
    ["unknown_token", "text-console-bloom-strong"],
  ] as const)("writes %s in %s", (outcome, tone) => {
    render(<ScanResultCard result={scan(outcome, true)} />)
    expect(screen.getByRole("status").querySelector("p")?.className).toContain(tone)
  })

  it("titles an unrecognised ticket with the unknown copy", () => {
    render(<ScanResultCard result={scan("unknown_token", true)} />)
    expect(screen.getByRole("status").textContent).toContain("result.unknown_title")
  })
})
