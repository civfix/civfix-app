import { describe, expect, it, vi } from "vitest"
import { screen } from "@testing-library/react"
import type { CleanupDTO, OrganizationDTO } from "@civfix/contract"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return {
    ...makeI18nMock(),
    useEventWhen: () => ({ dow: "Sat", timeWithZone: "9:00 AM UTC", timeZone: "UTC" }),
  }
})

import { renderConsole } from "@/components/console/__testing__/harness"
import { ConsoleOrgProvider } from "../console-context"
import { OrgEventsSection } from "./org-events-section"

const ORG: OrganizationDTO = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "koreatown-clean-streets",
  name: "Koreatown Clean Streets",
  verifiedStatus: "unverified",
  createdAt: "2026-09-01T00:00:00.000Z",
  myRole: "member",
}

const LINKED = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Koreatown sidewalk sweep on 6th St",
  scheduledAt: "2026-10-27T15:30:00.000Z",
  endsAt: "2026-10-27T18:30:00.000Z",
  timezone: "America/Los_Angeles",
  going: 4,
  address: "Lafayette Park",
  organizer: { id: "33333333-3333-4333-8333-333333333333", handle: "priyaktown", name: "Priya" },
} as unknown as CleanupDTO

function renderSection(myRole: OrganizationDTO["myRole"]) {
  const api = {
    listOrganizationEvents: vi
      .fn()
      .mockImplementation(({ when }: { when: string }) =>
        Promise.resolve({ items: when === "upcoming" ? [LINKED] : [], nextCursor: null }),
      ),
    listMyHostedEvents: vi.fn().mockResolvedValue({ items: [], nextCursor: null }),
  }
  renderConsole(
    <ConsoleOrgProvider org={{ ...ORG, myRole }}>
      <OrgEventsSection />
    </ConsoleOrgProvider>,
    { api: api as never },
  )
  return api
}

describe("OrgEventsSection", () => {
  // A member hosts none of the organization's events, so the hosted list (events you run) is empty for them;
  // they read the organization's own list instead of being told nothing is linked.
  it("shows a member the organization's linked events, not an empty hosted list", async () => {
    const api = renderSection("member")
    expect(await screen.findByText("Koreatown sidewalk sweep on 6th St")).toBeTruthy()
    expect(screen.queryByText("events.empty_title")).toBeNull()
    expect(screen.queryByText("events.subtitle")).toBeNull()
    expect(api.listMyHostedEvents).not.toHaveBeenCalled()
  })

  it("gives an owner the hosted list scoped to the organization", async () => {
    const api = renderSection("owner")
    expect(await screen.findByText("events.empty_title")).toBeTruthy()
    expect(api.listMyHostedEvents).toHaveBeenCalled()
    expect(api.listOrganizationEvents).not.toHaveBeenCalled()
  })
})
