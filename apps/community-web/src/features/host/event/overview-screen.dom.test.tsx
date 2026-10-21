import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, screen } from "@testing-library/react"
import type { CleanupDTO } from "@civfix/contract"
import { eventWhenLabel } from "@civfix/contract/datetime"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return makeI18nMock()
})

import { renderConsole } from "@/components/console/__testing__/harness"
import { ConsoleEventProvider } from "../console-context"
import { OverviewScreen } from "./overview-screen"

const EVENT_ID = "33333333-3333-4333-8333-333333333333"

function renderOverview(over: Partial<CleanupDTO>) {
  const event = {
    id: EVENT_ID,
    title: "River day",
    scheduledAt: "2026-09-20T17:00:00.000Z",
    endsAt: null,
    timezone: null,
    address: null,
    registrationOpensAt: null,
    registrationClosesAt: null,
    myCapabilities: [],
    ...over,
  } as unknown as CleanupDTO
  const pending = () => new Promise(() => {})
  renderConsole(
    <ConsoleEventProvider eventId={EVENT_ID} event={event}>
      <OverviewScreen />
    </ConsoleEventProvider>,
    {
      api: new Proxy({}, { get: () => vi.fn().mockImplementation(pending) }) as never,
    },
  )
}

afterEach(() => {
  cleanup()
})

describe("OverviewScreen details", () => {
  // The console says an event's when exactly as the app's event page does (the shared contract formatter).
  it("prints the event's when as the app's event line", () => {
    const event = { scheduledAt: "2026-09-20T16:00:00.000Z", endsAt: "2026-09-20T19:00:00.000Z" }
    renderOverview(event)
    const expected = eventWhenLabel(
      { ...event, timezone: null },
      { locale: "en", viewerTimeZone: "UTC" },
    )
    expect(screen.getByText(expected)).toBeTruthy()
  })

  it("leaves the registration window to Settings and links there, instead of a details line", () => {
    renderOverview({
      myCapabilities: ["manage_event"],
      registrationOpensAt: "2026-09-12T17:00:00.000Z",
      registrationClosesAt: "2026-09-19T17:00:00.000Z",
    } as Partial<CleanupDTO>)
    expect(screen.queryByText(/details\.registration/)).toBeNull()
    expect(document.body.textContent).not.toContain("→")
    expect(screen.getByRole("link", { name: /nav\.settings/ }).getAttribute("href")).toBe(
      `/manage/events/${EVENT_ID}/settings/`,
    )
  })

  it("offers no Settings row to a helper who cannot change the window", () => {
    renderOverview({ registrationClosesAt: "2026-09-19T17:00:00.000Z" })
    expect(screen.queryByText(/details\.registration/)).toBeNull()
    expect(screen.queryByRole("link", { name: /nav\.settings/ })).toBeNull()
  })
})
