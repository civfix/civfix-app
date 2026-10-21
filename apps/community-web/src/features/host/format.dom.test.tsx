import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { render, renderHook, screen } from "@testing-library/react"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return { ...makeI18nMock(), useViewerTimeZone: () => "America/New_York" }
})

import { useConsoleFormat } from "./format"

const AT = "2026-09-12T17:00:00.000Z"

function Probe({ timeZone }: { timeZone?: string }) {
  const format = useConsoleFormat(timeZone)
  return (
    <>
      <span data-testid="when">{format.whenLabel(AT)}</span>
      <span data-testid="zone">{format.zoneLabel(AT) ?? "none"}</span>
      <span data-testid="override">{format.whenLabel(AT, "America/Chicago")}</span>
    </>
  )
}

const text = (id: string) => screen.getByTestId(id).textContent

const deviceLabel = new Intl.DateTimeFormat("en", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
}).format(new Date(AT))

// The event line is the app's stamp: weekday, month, day, time, the year only outside the current one.
describe("useConsoleFormat time zones", () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-10-21T12:00:00.000Z"))
  })
  afterAll(() => {
    vi.useRealTimers()
  })

  it("renders an event instant in the EVENT's zone and names the zone when it differs", () => {
    render(<Probe timeZone="America/Los_Angeles" />)
    expect(text("when")).toBe("Sat, Sep 12, 10:00 AM PDT")
    expect(text("zone")).toBe("PDT")
  })

  it("drops the suffix when the event zone shares the viewer's offset", () => {
    render(<Probe timeZone="US/Eastern" />)
    expect(text("when")).toBe("Sat, Sep 12, 1:00 PM")
    expect(text("zone")).toBe("none")
  })

  it("falls back to the viewer's own zone, unsuffixed, for a legacy row with no zone", () => {
    render(<Probe />)
    expect(text("when")).toBe(deviceLabel)
    expect(text("zone")).toBe("none")
  })

  it("ignores an unusable zone rather than throwing in a render path", () => {
    render(<Probe timeZone="Mars/Olympus" />)
    expect(text("when")).toBe(deviceLabel)
  })

  it("lets a list row override the hook's zone per event", () => {
    render(<Probe timeZone="America/Los_Angeles" />)
    expect(text("override")).toBe("Sat, Sep 12, 12:00 PM CDT")
  })
})

describe("useConsoleFormat output", () => {
  const LA = "America/Los_Angeles"

  it("matches a freshly built Intl formatter for every value kind", () => {
    const { result } = renderHook(() => useConsoleFormat(LA))
    const format = result.current
    for (const value of [0, 7, 1234.5678, -42]) {
      expect(format.number(value)).toBe(new Intl.NumberFormat("en").format(value))
    }
    for (const value of [0, 0.1234, 1]) {
      expect(format.percent(value)).toBe(
        new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 }).format(value),
      )
    }
    const fresh = (options: Intl.DateTimeFormatOptions, timeZone: string) =>
      new Intl.DateTimeFormat("en", { ...options, timeZone }).format(new Date(AT))
    expect(format.date(AT)).toBe(fresh({ dateStyle: "medium" }, LA))
    expect(format.dateTime(AT)).toBe(fresh({ dateStyle: "medium", timeStyle: "short" }, LA))
    expect(format.time(AT)).toBe(fresh({ timeStyle: "short" }, LA))
    expect(format.dayShort(AT)).toBe(fresh({ month: "short", day: "numeric" }, LA))
    expect(format.time(AT, "Asia/Tokyo")).toBe(fresh({ timeStyle: "short" }, "Asia/Tokyo"))
  })

  it("leaves an empty or unreadable instant blank instead of throwing in a render", () => {
    const { result } = renderHook(() => useConsoleFormat(LA))
    const format = result.current
    for (const iso of ["", "not a date"]) {
      expect(format.date(iso)).toBe("")
      expect(format.dateTime(iso)).toBe("")
      expect(format.time(iso)).toBe("")
      expect(format.dayShort(iso)).toBe("")
    }
  })
})

describe("useConsoleFormat stamp", () => {
  const LA = "America/Los_Angeles"

  it("says a past moment like the app's stamps, with the year only outside the current one", () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-10-21T12:00:00.000Z"))
    try {
      const { result } = renderHook(() => useConsoleFormat(LA))
      expect(result.current.stamp("2026-10-18T03:34:00.000Z")).toBe("Sat, Oct 17, 8:34 PM")
      expect(result.current.stamp("2025-10-18T03:34:00.000Z")).toBe("Fri, Oct 17, 2025, 8:34 PM")
    } finally {
      vi.useRealTimers()
    }
  })
})
