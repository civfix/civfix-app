import { describe, expect, it, vi, beforeEach } from "vitest"
import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { CleanupDTO, EventTeamMemberDTO, PersonDTO } from "@civfix/contract"
import { EventTeamRoleSchema, SetMemberRoleRequestSchema } from "@civfix/contract"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return makeI18nMock()
})

import { renderConsole } from "@/components/console/__testing__/harness"
import { ConsoleEventProvider } from "../console-context"
import { INVITABLE_EVENT_TEAM_ROLES, SETTABLE_EVENT_MEMBER_ROLES } from "@civfix/ui/data"
import { TeamScreen } from "./team-screen"

const EVENT_ID = "33333333-3333-4333-8333-333333333333"
const MEMBER_ID = "44444444-4444-4444-8444-444444444444"
const EVENT = { id: EVENT_ID, title: "River day", myCapabilities: [] } as unknown as CleanupDTO

function person(over: Partial<PersonDTO> = {}): PersonDTO {
  return {
    id: MEMBER_ID,
    name: "Rosa",
    handle: "rosa",
    avatar: { seed: "rosa", palette: "moss" },
    followers: 0,
    following: 0,
    isFollowing: false,
    ...over,
  } as PersonDTO
}

function member(over: Partial<EventTeamMemberDTO> = {}): EventTeamMemberDTO {
  return {
    person: person(),
    role: "member",
    joinedAt: "2026-04-01T00:00:00.000Z",
    canRemove: true,
    canChangeRole: true,
    ...over,
  }
}

function renderTeam(members: EventTeamMemberDTO[]) {
  const client = {
    listEventTeam: vi.fn().mockResolvedValue({ members, invites: [] }),
    setCleanupMemberRole: vi.fn().mockResolvedValue({ ok: true }),
    inviteEventTeamMember: vi.fn(),
    revokeEventTeamInvite: vi.fn(),
  }
  const view = renderConsole(
    <ConsoleEventProvider eventId={EVENT_ID} event={EVENT}>
      <TeamScreen />
    </ConsoleEventProvider>,
    { api: client as never },
  )
  return { ...view, client }
}

beforeEach(() => {
  window.history.replaceState(null, "", `/manage/events/${EVENT_ID}/team/`)
})

describe("SETTABLE_EVENT_MEMBER_ROLES", () => {
  it("is exactly what the contract accepts - and never the organizer", () => {
    for (const role of SETTABLE_EVENT_MEMBER_ROLES) {
      expect(
        SetMemberRoleRequestSchema.safeParse({ id: EVENT_ID, userId: MEMBER_ID, role }).success,
      ).toBe(true)
    }
    expect(
      SetMemberRoleRequestSchema.safeParse({
        id: EVENT_ID,
        userId: MEMBER_ID,
        role: "organizer",
      }).success,
    ).toBe(false)
  })
})

describe("INVITABLE_EVENT_TEAM_ROLES", () => {
  it("is exactly the contract's invitable tuple, ordered most to least privileged", () => {
    expect(INVITABLE_EVENT_TEAM_ROLES).toEqual(["cohost", "coordinator", "staff"])
    for (const role of INVITABLE_EVENT_TEAM_ROLES) {
      expect(EventTeamRoleSchema.safeParse(role).success).toBe(true)
    }
    expect([...INVITABLE_EVENT_TEAM_ROLES].sort()).toEqual([...EventTeamRoleSchema.options].sort())
  })
})

describe("TeamScreen role cell", () => {
  it("offers co-host, coordinator, staff and attendee", async () => {
    renderTeam([member()])
    const select = await screen.findByLabelText("role.change_a11y(name=Rosa)")
    const values = Array.from(select.querySelectorAll("option")).map((option) =>
      option.getAttribute("value"),
    )
    expect(values).toEqual(["cohost", "coordinator", "staff", "member"])
    expect(values).not.toContain("organizer")
  })

  it("sends coordinator through the same confirm path as every other tier", async () => {
    const user = userEvent.setup()
    const { client } = renderTeam([member()])
    const select = await screen.findByLabelText("role.change_a11y(name=Rosa)")
    await user.selectOptions(select, "coordinator")
    await screen.findByText("role.confirm_title")
    await user.click(screen.getByRole("button", { name: "role.confirm_action" }))
    await waitFor(() =>
      expect(client.setCleanupMemberRole).toHaveBeenCalledWith({
        id: EVENT_ID,
        userId: MEMBER_ID,
        role: "coordinator",
      }),
    )
  })

  it("offers the role cell for a STAFF member", async () => {
    renderTeam([member({ role: "staff" })])
    expect(await screen.findByLabelText("role.change_a11y(name=Rosa)")).toBeTruthy()
  })

  it("never offers the cell for the organizer", async () => {
    renderTeam([member({ role: "organizer", canChangeRole: false })])
    await screen.findByText("Rosa")
    expect(screen.queryByLabelText("role.change_a11y(name=Rosa)")).toBeNull()
  })

  it("confirms before it writes, and sends the chosen role", async () => {
    const user = userEvent.setup()
    const { client } = renderTeam([member()])
    const select = await screen.findByLabelText("role.change_a11y(name=Rosa)")
    await user.selectOptions(select, "staff")

    expect(await screen.findByText("role.confirm_title")).toBeTruthy()
    expect(client.setCleanupMemberRole).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "role.confirm_action" }))
    await waitFor(() =>
      expect(client.setCleanupMemberRole).toHaveBeenCalledWith({
        id: EVENT_ID,
        userId: MEMBER_ID,
        role: "staff",
      }),
    )
  })

  it("writes nothing when the confirm is dismissed", async () => {
    const user = userEvent.setup()
    const { client } = renderTeam([member()])
    const select = await screen.findByLabelText("role.change_a11y(name=Rosa)")
    await user.selectOptions(select, "cohost")
    await screen.findByText("role.confirm_title")
    await user.click(screen.getByRole("button", { name: "action.cancel" }))
    await waitFor(() => expect(screen.queryByText("role.confirm_title")).toBeNull())
    expect(client.setCleanupMemberRole).not.toHaveBeenCalled()
  })
})

describe("TeamScreen invite drawer", () => {
  it("offers all three tiers, each with the line that says what it means, staff by default", async () => {
    const user = userEvent.setup()
    renderTeam([member()])
    await user.click(await screen.findByRole("button", { name: /invite.action/ }))

    const group = await screen.findByRole("group", { name: "invite.role" })
    const radios = within(group).getAllByRole<HTMLInputElement>("radio")
    expect(radios.map((radio) => radio.value)).toEqual(["cohost", "coordinator", "staff"])
    for (const tier of ["cohost", "coordinator", "staff"]) {
      expect(within(group).getByText(`role.hint_${tier}`)).toBeTruthy()
    }

    expect(within(group).getByRole("radio", { name: /role\.staff/ })).toHaveProperty("checked", true)
    await user.click(within(group).getByRole("radio", { name: /role\.coordinator/ }))
    expect(within(group).getByRole("radio", { name: /role\.coordinator/ })).toHaveProperty("checked", true)
    expect(within(group).getByRole("radio", { name: /role\.staff/ })).toHaveProperty("checked", false)
  })

  it("sends the coordinator tier the invite endpoint expects", async () => {
    const user = userEvent.setup()
    const { client } = renderTeam([member()])
    await user.click(await screen.findByRole("button", { name: /invite.action/ }))
    await user.click(await screen.findByRole("radio", { name: /role\.coordinator/ }))
    await user.type(screen.getByLabelText("invite.identifier_kind"), "rosa")
    await user.click(screen.getByRole("button", { name: "invite.send" }))

    await waitFor(() =>
      expect(client.inviteEventTeamMember).toHaveBeenCalledWith({
        id: EVENT_ID,
        identifierKind: "handle",
        identifier: "rosa",
        role: "coordinator",
      }),
    )
  })

  it("drops a pasted leading @ from a handle, as the organization invite does", async () => {
    const user = userEvent.setup()
    const { client } = renderTeam([member()])
    await user.click(await screen.findByRole("button", { name: /invite.action/ }))
    await user.type(screen.getByLabelText("invite.identifier_kind"), " @rosa ")
    await user.click(screen.getByRole("button", { name: "invite.send" }))

    await waitFor(() => expect(client.inviteEventTeamMember).toHaveBeenCalledTimes(1))
    expect(client.inviteEventTeamMember.mock.calls[0]![0]).toMatchObject({
      identifierKind: "handle",
      identifier: "rosa",
    })
  })
})
