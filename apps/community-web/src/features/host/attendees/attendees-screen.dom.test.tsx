import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { CleanupDTO, EventRegistrationDTO, EventSeatDTO } from "@civfix/contract"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return makeI18nMock()
})

import { renderConsole } from "@/components/console/__testing__/harness"
import { ConsoleEventProvider, ConsoleNavigationProvider } from "../console-context"
import { AttendeesScreen } from "./attendees-screen"

const EVENT_ID = "33333333-3333-4333-8333-333333333333"
const EVENT = {
  id: EVENT_ID,
  title: "River day",
  timezone: "America/Los_Angeles",
  myCapabilities: ["manage_event", "check_in"],
} as unknown as CleanupDTO

function seat(id: string, over: Partial<EventSeatDTO> = {}): EventSeatDTO {
  return { id, seatIndex: 0, status: "active", checkedInAt: null, noShowAt: null, ...over }
}

function registration(over: Partial<EventRegistrationDTO> = {}): EventRegistrationDTO {
  return {
    id: "reg_1",
    cleanupId: EVENT_ID,
    kind: "guest",
    guestName: "Ada",
    partySize: 2,
    seatCount: 2,
    seats: [seat("s1"), seat("s2")],
    status: "registered",
    source: "self",
    registeredAt: "2026-09-12T17:00:00.000Z",
    checkedInAt: null,
    ...over,
  } as EventRegistrationDTO
}

function renderAttendees(rows: EventRegistrationDTO[], event: CleanupDTO = EVENT) {
  const client = {
    listEventTicketTypes: vi.fn().mockResolvedValue({ items: [] }),
    listEventRegistrations: vi.fn().mockResolvedValue({ items: rows, nextCursor: null }),
    removeEventRegistration: vi.fn().mockResolvedValue({ ok: true }),
    checkInEventSeat: vi.fn().mockResolvedValue({ ok: true }),
    getEventRegistrationAnswers: vi.fn().mockResolvedValue({ answers: [] }),
  }
  renderConsole(
    <ConsoleNavigationProvider>
      <ConsoleEventProvider eventId={EVENT_ID} event={event}>
        <AttendeesScreen />
      </ConsoleEventProvider>
    </ConsoleNavigationProvider>,
    { api: client as never },
  )
  return client
}

beforeEach(() => {
  window.history.replaceState(null, "", `/manage/events/${EVENT_ID}/attendees/`)
})

const originalMatchMedia = window.matchMedia

afterEach(() => {
  cleanup()
  window.matchMedia = originalMatchMedia
})

describe("AttendeesScreen", () => {
  it("asks before removing the selected registrations, and passes the reason on", async () => {
    const user = userEvent.setup()
    const client = renderAttendees([registration()])
    await user.click(await screen.findByRole("checkbox", { name: "table.select_row(name=Ada)" }))
    await user.click(screen.getByRole("button", { name: /bulk\.remove/ }))
    expect(client.removeEventRegistration).not.toHaveBeenCalled()

    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText("bulk_remove.body(count=1)")).toBeTruthy()
    await user.type(within(dialog).getByLabelText(/remove\.reason/), "Duplicate")
    await user.click(within(dialog).getByRole("button", { name: "remove.confirm" }))
    await waitFor(() => expect(client.removeEventRegistration).toHaveBeenCalledTimes(1))
    expect(client.removeEventRegistration.mock.calls[0]![0]).toMatchObject({
      registrationId: "reg_1",
      reason: "Duplicate",
    })
  })

  it("closes the attendee drawer when the browser goes back", async () => {
    const user = userEvent.setup()
    renderAttendees([registration()])
    await user.click(await screen.findByRole("button", { name: "table.open_row(name=Ada)" }))
    expect(await screen.findByRole("dialog", { name: "Ada" })).toBeTruthy()

    await act(async () => {
      window.history.back()
      await new Promise((done) => window.addEventListener("popstate", done, { once: true }))
    })
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Ada" })).toBeNull())
  })

  it("closes the attendee drawer when a filter drops its row, so it cannot reopen later", async () => {
    const user = userEvent.setup()
    const client = renderAttendees([registration()])
    client.listEventRegistrations.mockImplementation(async (req: { filter?: string }) => ({
      items: req.filter === "checked_in" ? [] : [registration()],
      nextCursor: null,
    }))
    await user.click(await screen.findByRole("button", { name: "table.open_row(name=Ada)" }))
    expect(await screen.findByRole("dialog", { name: "Ada" })).toBeTruthy()

    await user.click(screen.getByRole("button", { name: "filter.checked_in" }))
    await waitFor(() => expect(new URLSearchParams(window.location.search).get("attendee")).toBeNull())

    await user.click(screen.getByRole("button", { name: "filter.all" }))
    await screen.findByRole("button", { name: "table.open_row(name=Ada)" })
    expect(screen.queryByRole("dialog", { name: "Ada" })).toBeNull()
  })

  it("clears the bulk selection when the status tab changes", async () => {
    const user = userEvent.setup()
    renderAttendees([registration()])
    await user.click(await screen.findByRole("checkbox", { name: "table.select_row(name=Ada)" }))
    expect(screen.getByRole("button", { name: /bulk\.remove/ })).toBeTruthy()

    await user.click(screen.getByRole("button", { name: "filter.registered" }))
    await waitFor(() => expect(screen.queryByRole("button", { name: /bulk\.remove/ })).toBeNull())
  })

  it("checks in every pending seat with one summary toast", async () => {
    const user = userEvent.setup()
    const client = renderAttendees([registration()])
    await user.click(await screen.findByRole("button", { name: "table.open_row(name=Ada)" }))
    await user.click(await screen.findByRole("button", { name: "drawer.check_in_all(count=2)" }))
    await waitFor(() => expect(client.checkInEventSeat).toHaveBeenCalledTimes(2))
    expect(await screen.findAllByText("bulk.checked_in(count=2)")).not.toHaveLength(0)
    expect(screen.queryByText("drawer.checked_in")).toBeNull()
  })

  it("stamps registration times in the event's zone and leaves an empty ticket cell blank", async () => {
    renderAttendees([registration({ ticketTypeName: null })])
    const at = new Date("2026-09-12T17:00:00.000Z")
    const year = (date: Date) =>
      new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "America/Los_Angeles" }).format(date)
    const eventZoneStamp = new Intl.DateTimeFormat("en", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      ...(year(at) === year(new Date()) ? {} : { year: "numeric" as const }),
      timeZone: "America/Los_Angeles",
    }).format(at)
    expect(await screen.findAllByText(eventZoneStamp)).not.toHaveLength(0)

    const table = screen.getByRole("table")
    const headers = within(table).getAllByRole("columnheader").map((cell) => cell.textContent ?? "")
    const ticketColumn = headers.findIndex((text) => text.includes("column.ticket_type"))
    const checkedInColumn = headers.findIndex((text) => text.includes("column.checked_in_at"))
    const [, row] = within(table).getAllByRole("row")
    const cells = within(row!).getAllByRole("cell")
    expect(cells[ticketColumn]!.textContent).toBe("")
    expect(cells[checkedInColumn]!.textContent).toBe("")
    expect(within(table).queryByText("state.no_value")).toBeNull()
  })

  it("says a phone row's spots in words and drops an empty ticket instead of printing a dash", async () => {
    window.matchMedia = ((query: string) => ({
      matches: query === "(max-width: 767px)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia
    renderAttendees([
      registration({ ticketTypeName: null }),
      registration({ id: "reg_2", guestName: "Bo", ticketTypeName: "Crew lead", seatCount: 1 }),
    ])
    expect(await screen.findByText("roster.seats(count=2)")).toBeTruthy()
    expect(screen.getByText("Crew lead · roster.seats(count=1)")).toBeTruthy()
  })

  it("tells screen readers None for an empty ticket type and an unanswered question", async () => {
    const user = userEvent.setup()
    const client = renderAttendees([registration({ ticketTypeName: null })], {
      ...EVENT,
      myCapabilities: [...EVENT.myCapabilities, "view_answers"],
    })
    client.getEventRegistrationAnswers.mockResolvedValue({
      answers: [{ questionId: "q1", prompt: "Dietary needs", value: null }],
    })
    await user.click(await screen.findByRole("button", { name: "table.open_row(name=Ada)" }))
    const drawer = await screen.findByRole("dialog", { name: "Ada" })

    const ticketType = within(drawer).getByText("drawer.ticket_type").nextElementSibling
    expect(within(ticketType as HTMLElement).getByText("state.no_value").className).toContain(
      "sr-only",
    )
    const answer = (await within(drawer).findByText("Dietary needs")).nextElementSibling
    expect(within(answer as HTMLElement).getByText("state.no_value").className).toContain(
      "sr-only",
    )
  })

  it("heads the waitlist's party column with a real label", async () => {
    window.history.replaceState(null, "", `/manage/events/${EVENT_ID}/attendees/?status=waitlisted`)
    renderAttendees([registration()])
    expect(await screen.findAllByText("drawer.party")).not.toHaveLength(0)
    expect(screen.queryByText("column.party")).toBeNull()
  })
})
