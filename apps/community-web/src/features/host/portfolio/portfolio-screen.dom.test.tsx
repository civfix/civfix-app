import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { HostedEventDTO } from "@civfix/contract"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return {
    ...makeI18nMock(),
    useEventWhen: () => ({ dow: "Sat", timeWithZone: "9:00 AM UTC", timeZone: "UTC" }),
  }
})

import { renderConsole } from "@/components/console/__testing__/harness"
import { ConsoleNavigationProvider } from "../console-context"
import { PortfolioScreen } from "./portfolio-screen"

const RATE = { value: null, suppressed: true }

function hosted(over: Partial<HostedEventDTO> = {}): HostedEventDTO {
  return {
    id: "e1",
    title: "Echo Park sweep",
    startsAt: "2030-10-25T16:00:00.000Z",
    endsAt: "2030-10-25T19:00:00.000Z",
    status: "upcoming",
    visibility: "public",
    registeredCount: 4,
    checkedInCount: 0,
    waitlistCount: 0,
    myCapabilities: ["manage_event", "broadcast"],
    myRole: "organizer",
    ...over,
  } as HostedEventDTO
}

const ORG = { id: "o1", name: "Koreatown Clean Streets", slug: "kcs", logoUrl: null }

function renderPortfolio({
  orgs = [],
  upcoming = [],
  past = [],
}: { orgs?: readonly object[]; upcoming?: HostedEventDTO[]; past?: HostedEventDTO[] } = {}) {
  const client = {
    listMyOrganizations: vi.fn().mockResolvedValue({ items: orgs }),
    listMyHostedEvents: vi
      .fn()
      .mockImplementation(({ when }: { when: string }) =>
        Promise.resolve({ items: when === "past" ? past : upcoming, nextCursor: null }),
      ),
    hostedEventsAnalytics: vi.fn().mockResolvedValue({
      generatedAt: "2026-09-12T17:00:00.000Z",
      range: "90d",
      k: 11,
      totals: { events: 3, registrations: null, checkIns: null, uniqueAttendees: null },
      series: [
        { day: "2026-09-01", value: 14 },
        { day: "2026-09-02", value: 20 },
        { day: "2026-09-03", value: null, suppressed: true },
      ],
      byEvent: { rows: [], panelSuppressed: true },
      repeatAttendance: RATE,
      averageCheckInRate: RATE,
      bestDayTime: null,
      topVolunteers: [],
    }),
  }
  renderConsole(
    <ConsoleNavigationProvider>
      <PortfolioScreen notFoundPath={null} />
    </ConsoleNavigationProvider>,
    { api: client as never },
  )
  return client
}

beforeEach(() => {
  window.history.replaceState(null, "", "/manage/")
})

afterEach(() => {
  cleanup()
})

describe("PortfolioScreen analytics", () => {
  it("leaves totals to the analytics page: no KPI tiles, no analytics read, one row that links there", async () => {
    const client = renderPortfolio({ upcoming: [hosted()] })
    expect(await screen.findByText("Echo Park sweep")).toBeTruthy()
    expect(screen.queryByRole("region", { name: "kpis.heading" })).toBeNull()
    expect(screen.queryByText(/suppressed\.note/)).toBeNull()
    expect(client.hostedEventsAnalytics).not.toHaveBeenCalled()
    expect(screen.getByRole("link", { name: /list\.analytics_row/ }).getAttribute("href")).toBe(
      "/host/analytics/",
    )
  })

  it("shows only the first-event state while nothing is hosted, as the app's first-event card does", async () => {
    renderPortfolio()
    expect(await screen.findByText("list.empty_title_all")).toBeTruthy()
    expect(screen.getAllByRole("button", { name: "list.create" })).toHaveLength(1)
    expect(screen.queryByRole("link", { name: /list\.analytics_row/ })).toBeNull()
  })
})

describe("PortfolioScreen mirrors the app's Event dashboard page", () => {
  it("picks whose events with the app's scope button and menu, not a native select", async () => {
    const user = userEvent.setup()
    renderPortfolio({ orgs: [ORG], upcoming: [hosted()] })
    const scope = await screen.findByRole("button", { name: "event-dashboard:scope.a11y(name=list.all_orgs)" })
    expect(screen.queryByRole("combobox")).toBeNull()
    expect(scope.getAttribute("aria-haspopup")).toBe("dialog")

    await user.click(scope)
    const menu = screen.getByRole("dialog", { name: "event-dashboard:scope.menu_a11y" })
    expect(within(menu).getByRole("button", { name: "list.all_orgs" }).getAttribute("aria-current")).toBe("true")
    await user.click(within(menu).getByRole("button", { name: ORG.name }))
    expect(new URLSearchParams(window.location.search).get("status")).toBe(ORG.id)
  })

  it("offers Create event as the app's outlined secondary pill with the plus glyph beside the scope", async () => {
    renderPortfolio({ upcoming: [hosted()] })
    const create = await screen.findByRole("button", { name: "list.create" })
    expect(create.className).toContain("border-console-line-strong")
    expect(create.querySelector("svg")).not.toBeNull()
  })

  it("ends each row with the app's actions menu, holding only what the console can reach", async () => {
    const user = userEvent.setup()
    renderPortfolio({ upcoming: [hosted()] })
    await user.click(
      await screen.findByRole("button", { name: "event-dashboard:events.actions_a11y(title=Echo Park sweep)" }),
    )
    const menu = screen.getByRole("dialog", { name: "event-dashboard:events.actions_a11y(title=Echo Park sweep)" })
    const links = within(menu).getAllByRole("link")
    expect(links.map((link) => link.textContent)).toEqual([
      "event-dashboard:events.edit",
      "event-dashboard:events.open_chat",
      "event-dashboard:events.announce",
    ])
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/cleanups/e1/edit/",
      "/messages/e1/",
      "/manage/events/e1/broadcasts/new/",
    ])
  })

  it("leaves the menu out for actions a team member cannot take", async () => {
    renderPortfolio({ upcoming: [hosted({ status: "cancelled", myCapabilities: ["view_roster"], myRole: "staff" })] })
    expect(await screen.findByText("Echo Park sweep")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /events\.actions_a11y/ })).toBeNull()
  })

  it("draws Analytics as a flush setting row with a chevron, and Show more as the underlined tertiary", async () => {
    renderPortfolio({
      upcoming: [hosted()],
      past: [1, 2, 3, 4].map((n) =>
        hosted({ id: `p${n}`, title: `Past ${n}`, startsAt: "2026-01-0" + n + "T16:00:00.000Z", endsAt: null }),
      ),
    })
    const analytics = await screen.findByRole("link", { name: /list\.analytics_row/ })
    expect(analytics.querySelector(".lucide-chevron-right")).not.toBeNull()
    expect(analytics.querySelector(".lucide-arrow-up-right")).toBeNull()
    expect(analytics.parentElement?.className ?? "").not.toContain("bg-console-surface")
    expect((await screen.findByRole("button", { name: "list.show_more" })).className).toContain("underline")
  })
})
