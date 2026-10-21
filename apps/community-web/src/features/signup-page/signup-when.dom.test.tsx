import { afterEach, describe, expect, it, vi } from "vitest"
import type * as ApiModule from "@/lib/api"
import { act, cleanup, render } from "@testing-library/react"
import { eventWhenLabel } from "@civfix/contract/datetime"

import { signupPage } from "./__fixtures__"

const getPublicEventPage = vi.fn<(...args: unknown[]) => unknown>()
let language = "en"
let weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

vi.mock("@civfix/ui/i18n", () => ({
  useT: () => ({ t: (key: string) => key, i18n: { language } }),
  Trans: ({ i18nKey }: { i18nKey: string }) => <>{i18nKey}</>,
  useRelativeTime: () => ({ weekdays }),
}))
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof ApiModule>()),
  api: {
    getPublicEventPage: (...args: unknown[]) => getPublicEventPage(...args),
    recordEventPageView: async () => ({}),
  },
}))
vi.mock("./registration-widget", () => ({ RegistrationWidget: () => null }))

const { SignupView } = await import("./signup-view")

// 02:00 UTC on a Sunday is 22:00 the Saturday before in New York, so the zone decides the day and the hour.
const STARTS_AT = "2026-09-13T02:00:00.000Z"

async function whenLine(event: Record<string, unknown>): Promise<string | null> {
  const page = signupPage(STARTS_AT)
  getPublicEventPage.mockResolvedValue({ ...page, event: { ...page.event, ...event } })
  window.history.replaceState(null, "", "/e/beach-cleanup/")
  await act(async () => {
    render(<SignupView />)
  })
  expect(document.querySelector("h1")?.textContent).toBe("Beach cleanup")
  return document.querySelector(".signup-when")?.textContent ?? null
}

function visitorZoneLabel(): string {
  return eventWhenLabel(
    { scheduledAt: STARTS_AT, endsAt: null, timezone: null },
    { locale: "en-US", weekdays, viewerTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
  )
}

afterEach(() => {
  cleanup()
  getPublicEventPage.mockReset()
  language = "en"
  weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
})

describe("the public sign-up page's when line", () => {
  it("formats in the visitor's active locale, in the event's own zone", async () => {
    language = "de"
    weekdays = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]
    const when = await whenLine({ timezone: "America/New_York" })
    expect(when).toMatch(/^Sa, /)
    expect(when).toContain("12.")
    expect(when).toContain("22:00")
  })

  it("shows an event without a usable zone in the visitor's zone", async () => {
    language = "en-US"
    expect(await whenLine({ timezone: null })).toBe(visitorZoneLabel())
    cleanup()
    expect(await whenLine({ timezone: "Mars/Olympus" })).toBe(visitorZoneLabel())
  })

  it("leaves out an unreadable start", async () => {
    expect(await whenLine({ startsAt: "nonsense", timezone: "America/New_York" })).toBeNull()
  })
})
