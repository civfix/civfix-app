import { existsSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { folderSourceFiles } from "../../../../__tests__/sourceGuards"
import type {
  HostedEventDTO,
  HostedEventsAnalyticsResponse,
  OrganizationDTO,
  OrganizationInviteDTO,
  OrganizationMemberDTO,
} from "@civfix/contract"
import { MAX_ORG_INVITES_PER_ORG } from "@civfix/contract"
import { can } from "@civfix/contract/host"
import {
  canManageOrgTeam,
  canSetOrgMemberRole,
  collaboratorErrorKey,
  dashboardScope,
  duplicateErrorKey,
  duplicateReady,
  firstEventState,
  hostedEventActions,
  hostedEventHasActions,
  hostedEventPhase,
  hostedEventStatus,
  impactModel,
  nextDuplicateStart,
  nextUpEvent,
  orderedOrgMembers,
  orgInviteErrorKey,
  orgInviteIdentifierErrorKey,
  orgInviteQuotaReached,
  orgMemberActions,
  orgMemberHasActions,
  pastRowMeta,
  pendingOrgInvites,
  portfolioKpis,
} from "../dashboardModel"
import { hasHostCapability } from "../../../../data/hooks/host"
import { hostedEventFacts } from "../../../../data/hostedEventFacts"

const DAY_MS = 86_400_000

const source = (file: string): string =>
  readFileSync(new URL(file, import.meta.url), "utf8")

const DASHBOARD_PAGE_FILES = [
  "../../EventDashboardBody.tsx",
  "../DashboardHeader.tsx",
  "../HostedEventsSection.tsx",
  "../useHostedEventNav.ts",
]

/** The body plus every file in the dashboard folder, so a part split out later is guarded too. */
const DASHBOARD_FILES = folderSourceFiles(
  new URL("../", import.meta.url),
  new URL("../../EventDashboardBody.tsx", import.meta.url),
)

const dashboardNavSource = (): string => source("../useHostedEventNav.ts")

const catalog = (lng: string, ns: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(new URL(`../../../../i18n/locales/${lng}/${ns}.json`, import.meta.url), "utf8"),
  ) as Record<string, unknown>

function org(id: string, over: Partial<OrganizationDTO> = {}): OrganizationDTO {
  return {
    id,
    slug: id,
    name: id.toUpperCase(),
    verifiedStatus: "unverified",
    createdAt: "2026-01-01T00:00:00.000Z",
    myRole: "member",
    ...over,
  } as OrganizationDTO
}

function hosted(over: Partial<HostedEventDTO> = {}): HostedEventDTO {
  return {
    id: "e1",
    title: "Cleanup",
    startsAt: "2026-09-20T17:00:00.000Z",
    endsAt: "2026-09-20T21:00:00.000Z",
    status: "upcoming",
    visibility: "public",
    registeredCount: 4,
    checkedInCount: 0,
    waitlistCount: 0,
    myCapabilities: [],
    myRole: null,
    ...over,
  } as HostedEventDTO
}

function member(
  id: string,
  role: OrganizationMemberDTO["role"],
  over: Partial<OrganizationMemberDTO> = {},
): OrganizationMemberDTO {
  return {
    person: { id, name: id, handle: id, deleted: false },
    role,
    joinedAt: "2026-01-01T00:00:00.000Z",
    canRemove: true,
    ...over,
  } as OrganizationMemberDTO
}

function invite(id: string, over: Partial<OrganizationInviteDTO> = {}): OrganizationInviteDTO {
  return {
    id,
    organizationId: "o1",
    email: null,
    user: null,
    role: "member",
    status: "pending",
    invitedBy: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    expiresAt: "2026-02-01T00:00:00.000Z",
    ...over,
  } as OrganizationInviteDTO
}

describe("dashboard scope", () => {
  it("hides the selector and stays personal when the viewer is in no org", () => {
    const scope = dashboardScope([], "o1")
    expect(scope.selectorVisible).toBe(false)
    expect(scope.orgId).toBeNull()
    expect(scope.org).toBeNull()
  })

  it("shows the selector as soon as the viewer can act for one org", () => {
    const scope = dashboardScope([org("o1")], null)
    expect(scope.selectorVisible).toBe(true)
    expect(scope.orgId).toBeNull()
  })

  it("honours the remembered org", () => {
    const scope = dashboardScope([org("o1"), org("o2")], "o2")
    expect(scope.org?.id).toBe("o2")
    expect(scope.orgId).toBe("o2")
  })

  it("falls back to you when the remembered org is no longer actable", () => {
    const scope = dashboardScope([org("o1")], "vanished")
    expect(scope.orgId).toBeNull()
    expect(scope.org).toBeNull()
    expect(scope.selectorVisible).toBe(true)
  })
})

describe("event row actions", () => {
  const now = new Date("2026-09-10T12:00:00.000Z")

  it("gives an organizer every action", () => {
    const actions = hostedEventActions(hosted({ myRole: "organizer" }), now)
    expect(actions).toEqual({
      hostTools: true,
      chat: true,
      announce: true,
      duplicate: true,
      edit: true,
    })
  })

  it("gives a staff member only host tools", () => {
    const actions = hostedEventActions(hosted({ myRole: "staff" }), now)
    expect(actions).toEqual({
      hostTools: true,
      chat: true,
      announce: false,
      duplicate: false,
      edit: false,
    })
    expect(hostedEventHasActions(actions)).toBe(true)
  })

  it("prefers the server capability list over the legacy role fallback", () => {
    const event = hosted({ myRole: "organizer", myCapabilities: ["view_roster"] })
    expect(hasHostCapability(event, "manage_event")).toBe(false)
    expect(hostedEventActions(event, now)).toEqual({
      hostTools: true,
      chat: true,
      announce: false,
      duplicate: false,
      edit: false,
    })
  })

  it("gives a plain attendee the group chat and nothing else - the chat is every event's", () => {
    const actions = hostedEventActions(hosted(), now)
    expect(actions).toEqual({
      hostTools: false,
      chat: true,
      announce: false,
      duplicate: false,
      edit: false,
    })
    expect(hostedEventHasActions(actions)).toBe(true)
  })

  it("lets broadcast alone unlock the announcement action", () => {
    const actions = hostedEventActions(hosted({ myCapabilities: ["broadcast"] }), now)
    expect(actions.announce).toBe(true)
    expect(actions.duplicate).toBe(false)
  })

  it("retires Edit once the event has ended, because the server freezes it there", () => {
    const organizer = { myRole: "organizer" as const }
    const past = hosted({
      ...organizer,
      startsAt: "2026-09-08T17:00:00.000Z",
      endsAt: "2026-09-08T21:00:00.000Z",
    })
    expect(hostedEventActions(past, now).edit).toBe(false)
    expect(hostedEventActions(past, now).duplicate).toBe(true)
  })

  it("keeps Edit on an UNDERWAY event and drops it on a cancelled one", () => {
    const organizer = { myRole: "organizer" as const }
    const underway = hosted({
      ...organizer,
      startsAt: "2026-09-10T11:00:00.000Z",
      endsAt: "2026-09-10T15:00:00.000Z",
    })
    expect(hostedEventActions(underway, now).edit).toBe(true)
    const gone = hosted({ ...organizer, status: "cancelled" })
    expect(hostedEventActions(gone, now).edit).toBe(false)
    expect(hostedEventActions(gone, now).announce).toBe(false)
    expect(hostedEventActions(gone, now).chat).toBe(false)
  })
})

describe("org role gating", () => {
  it("lets owners and admins manage the team", () => {
    expect(canManageOrgTeam("owner")).toBe(true)
    expect(canManageOrgTeam("admin")).toBe(true)
    expect(canManageOrgTeam("member")).toBe(false)
    expect(canManageOrgTeam(null)).toBe(false)
  })

})

describe("collaborator actions", () => {
  it("reserves the ROLE change for the owner and leaves removal to any manager, as the console does", () => {
    expect(canSetOrgMemberRole("owner")).toBe(true)
    expect(canSetOrgMemberRole("admin")).toBe(false)
    expect(canSetOrgMemberRole("member")).toBe(false)
    expect(
      orgMemberActions({
        member: member("u1", "member"),
        viewerId: "u9",
        canManage: true,
        canSetRole: false,
        lastAdmin: false,
      }),
    ).toEqual({ roles: [], canRemove: true })
    expect(
      orgMemberActions({
        member: member("u1", "member", { canRemove: false }),
        viewerId: "u9",
        canManage: true,
        canSetRole: false,
        lastAdmin: false,
      }),
    ).toEqual({ roles: [], canRemove: false })
  })

  it("lets an org admin manage the roster without inheriting the event team", () => {
    expect(canManageOrgTeam("admin")).toBe(true)
    expect(can({ eventRole: null, orgRole: "admin" }, "manage_org_members")).toBe(true)
    expect(can({ eventRole: null, orgRole: "admin" }, "manage_team")).toBe(false)
    expect(can({ eventRole: null, orgRole: "owner" }, "manage_org_members")).toBe(true)
  })

  it("offers nothing to a member who cannot manage the team", () => {
    expect(orgMemberActions({ member: member("u1", "member"), viewerId: "u9", canManage: false, canSetRole: false, lastAdmin: false }))
      .toEqual({ roles: [], canRemove: false })
  })

  it("never offers actions on the owner or on yourself", () => {
    expect(
      orgMemberHasActions(
        orgMemberActions({ member: member("u1", "owner"), viewerId: "u9", canManage: true, canSetRole: true, lastAdmin: false }),
      ),
    ).toBe(false)
    expect(
      orgMemberHasActions(
        orgMemberActions({ member: member("u9", "admin"), viewerId: "u9", canManage: true, canSetRole: true, lastAdmin: false }),
      ),
    ).toBe(false)
  })

  it("offers the other role and removal to a manager", () => {
    expect(orgMemberActions({ member: member("u1", "member"), viewerId: "u9", canManage: true, canSetRole: true, lastAdmin: false }))
      .toEqual({ roles: ["admin"], canRemove: true })
  })

  it("honours canRemove from the server", () => {
    const actions = orgMemberActions({
      member: member("u1", "admin", { canRemove: false }),
      viewerId: "u9",
      canManage: true,
      canSetRole: true,
      lastAdmin: false,
    })
    expect(actions).toEqual({ roles: ["member"], canRemove: false })
  })

  it("pre-disables demotion and removal on the last admin seat rather than waiting for the server", () => {
    expect(
      orgMemberActions({
        member: member("u1", "admin"),
        viewerId: "u9",
        canManage: true,
        canSetRole: true,
        lastAdmin: true,
      }),
    ).toEqual({ roles: [], canRemove: false })
  })

  it("still manages plain members while the org is down to one admin", () => {
    expect(
      orgMemberActions({
        member: member("u1", "member"),
        viewerId: "u9",
        canManage: true,
        canSetRole: true,
        lastAdmin: true,
      }),
    ).toEqual({ roles: ["admin"], canRemove: true })
  })

  it("orders owners first, then admins, then members by name", () => {
    const ordered = orderedOrgMembers([
      member("zoe", "member"),
      member("amy", "member"),
      member("bo", "owner"),
      member("cy", "admin"),
    ])
    expect(ordered.map((row) => row.person.id)).toEqual(["bo", "cy", "amy", "zoe"])
  })

  it("counts only pending invites against the org quota", () => {
    const pending = Array.from({ length: MAX_ORG_INVITES_PER_ORG }, (_unused, index) =>
      invite(`i${index}`),
    )
    expect(orgInviteQuotaReached(pending)).toBe(true)
    expect(orgInviteQuotaReached([...pending.slice(1), invite("gone", { status: "revoked" })])).toBe(
      false,
    )
    expect(pendingOrgInvites([invite("a"), invite("b", { status: "declined" })])).toHaveLength(1)
  })
})

describe("duplicate scheduling", () => {
  const now = new Date("2026-09-10T12:00:00.000Z")
  const LA = "America/Los_Angeles"
  const carrier = (wall: { year: number; month: number; day: number; hours: number; minutes: number }) =>
    new Date(wall.year, wall.month - 1, wall.day, wall.hours, wall.minutes, 0, 0)

  it("lands a copy of a future event a week after it, never on the original's own start", () => {
    const seeded = nextDuplicateStart("2026-09-20T17:00:00.000Z", LA, now)
    expect(new Date(seeded.instantMs).toISOString()).toBe("2026-09-27T17:00:00.000Z")
    expect(seeded.wallClock).toEqual({ year: 2026, month: 9, day: 27, hours: 10, minutes: 0 })
  })

  it("rolls a past start forward in whole weeks so the weekday and the EVENT-zone clock survive", () => {
    const seeded = nextDuplicateStart("2026-08-20T17:00:00.000Z", LA, now)
    expect(seeded.instantMs).toBeGreaterThan(now.getTime())
    expect(seeded.wallClock.hours).toBe(10)
    expect(seeded.wallClock.minutes).toBe(0)
    expect((seeded.instantMs - Date.parse("2026-08-20T17:00:00.000Z")) % (7 * DAY_MS)).toBe(0)
  })

  it("holds the wall clock across a daylight-saving boundary in the EVENT's zone", () => {
    const afterSpring = new Date("2027-03-13T19:00:00.000Z")
    const seeded = nextDuplicateStart("2027-03-06T18:00:00.000Z", LA, afterSpring)
    expect(seeded.instantMs).toBeGreaterThan(afterSpring.getTime())
    expect(seeded.wallClock.hours).toBe(10)
    expect(new Date(seeded.instantMs).toISOString()).toBe("2027-03-20T17:00:00.000Z")
    expect(duplicateReady(carrier(seeded.wallClock), carrier(seeded.wallClock), LA, afterSpring)).toBe(
      true,
    )
  })

  it("falls back to a week out when the source start does not parse", () => {
    const seeded = nextDuplicateStart("not-a-date", LA, now)
    expect(seeded.instantMs).toBe(now.getTime() + 7 * DAY_MS)
  })

  it("reads the wall clock in the EVENT zone, not the viewer's, when judging the future", () => {
    const nine = new Date(2026, 8, 10, 9, 0, 0, 0)
    expect(duplicateReady(nine, nine, "Pacific/Honolulu", now)).toBe(true)
    expect(duplicateReady(nine, nine, "Europe/Berlin", now)).toBe(false)
  })

  it("refuses a copy scheduled in the past", () => {
    const past = new Date(now.getTime() - DAY_MS)
    expect(duplicateReady(past, past, LA, now)).toBe(false)
    const future = new Date(now.getTime() + DAY_MS)
    expect(duplicateReady(future, future, LA, now)).toBe(true)
    expect(duplicateReady(null, future, LA, now)).toBe(false)
  })
})

describe("error copy", () => {
  const en = catalog("en", "event-dashboard") as {
    events: Record<string, string>
    team: Record<string, string>
  }

  const leaf = (key: string): string | undefined => {
    const [section, rest] = key.split(".") as ["events" | "team", string]
    return en[section]?.[rest]
  }

  it("maps every duplicate error code to real copy", () => {
    for (const code of ["FORBIDDEN", "NOT_FOUND", "RATE_LIMITED", "VALIDATION", undefined]) {
      expect(leaf(duplicateErrorKey(code))).toBeTruthy()
    }
  })

  it("maps every collaborator and invite error code to real copy", () => {
    for (const code of ["CONFLICT", "FORBIDDEN", "NOT_FOUND", undefined]) {
      expect(leaf(collaboratorErrorKey(code))).toBeTruthy()
    }
    for (const code of ["NOT_FOUND", "CONFLICT", "FORBIDDEN", "RATE_LIMITED", "VALIDATION", undefined]) {
      expect(leaf(orgInviteErrorKey(code))).toBeTruthy()
    }
    expect(leaf(orgInviteIdentifierErrorKey("email"))).toBeTruthy()
    expect(leaf(orgInviteIdentifierErrorKey("handle"))).toBeTruthy()
  })
})

describe("dashboard wiring", () => {
  it("puts the dashboard row on the own-profile body", () => {
    const body = source("../../../ProfileBody.tsx")
    expect(body).toContain("dashboard.title")
    expect(body).toContain('pushKind("event-dashboard")')
    expect(body).toContain("requireAuth")
  })

  it("names the dashboard row in every locale, with no subtitle under it", () => {
    for (const lng of ["en", "es", "de", "ko"]) {
      const profile = catalog(lng, "profile") as { dashboard?: Record<string, string> }
      expect(profile.dashboard?.title, lng).toBeTruthy()
      expect(profile.dashboard?.sub, lng).toBeUndefined()
    }
    expect(source("../../../ProfileBody.tsx")).not.toContain("dashboard.sub")
  })

  it("keeps the dashboard body clear of the feed", () => {
    for (const file of DASHBOARD_FILES) {
      expect(readFileSync(file, "utf8"), file.pathname).not.toContain("FeedBody")
      expect(readFileSync(file, "utf8"), file.pathname).not.toContain("feed/")
    }
    expect(source("../../EventDashboardBody.tsx")).toContain("./dashboard/HostedEventsSection")
  })

  it("routes the row actions at the nav kinds the plan named", () => {
    const body = dashboardNavSource()
    expect(body).toContain('kind: "create-cleanup"')
    expect(body).toContain('kind: "edit-cleanup"')
    expect(body).toContain('kind: "host-announce"')
    expect(body).toContain('roomKind: "cleanup"')
    expect(body).toContain("openHostDashboard")
  })

  it("stops pointing the host at the web console at all", () => {
    for (const file of DASHBOARD_FILES) {
      expect(readFileSync(file, "utf8"), file.pathname).not.toContain("ConsoleLinkRow")
    }
    expect(source("../../HostModeBody.tsx")).not.toContain("ConsoleLinkRow")
  })

  it("sends an announcement straight through the new endpoint, with no draft machine in between", () => {
    const announce = source("../../HostAnnounceBody.tsx")
    expect(announce).toContain("useCreateAnnouncement")
    expect(announce).toContain("useAudiencePreview")
    expect(announce).not.toContain("useQuickBroadcast")
    expect(announce).not.toContain("retainedDraft")
    const store = source("../dashboardStore.ts")
    expect(store).not.toContain("broadcastPreset")
  })
})

function row(id: string, over: Partial<HostedEventDTO> = {}): HostedEventDTO {
  return hosted({ id, title: id.toUpperCase(), ...over })
}

describe("next up", () => {
  const now = new Date("2026-09-10T12:00:00.000Z")

  it("picks the soonest event that has not ended", () => {
    const next = nextUpEvent(
      [
        row("late", { startsAt: "2026-09-25T17:00:00.000Z" }),
        row("soon", { startsAt: "2026-09-12T17:00:00.000Z" }),
      ],
      now,
    )
    expect(next?.event.id).toBe("soon")
    expect(next?.phase).toBe("upcoming")
  })

  it("promotes a live event over a sooner-listed upcoming one", () => {
    const next = nextUpEvent(
      [
        row("soon", { startsAt: "2026-09-11T09:00:00.000Z" }),
        row("live", { startsAt: "2026-09-10T13:00:00.000Z", status: "active" }),
      ],
      now,
    )
    expect(next?.event.id).toBe("live")
    expect(next?.phase).toBe("live")
  })

  it("has nothing to show once every event is over or cancelled", () => {
    expect(
      nextUpEvent(
        [
          row("over", { startsAt: "2026-09-08T17:00:00.000Z", endsAt: "2026-09-08T21:00:00.000Z" }),
          row("gone", { status: "cancelled" }),
        ],
        now,
      ),
    ).toBeNull()
  })

  it("ignores a STORED done on a row whose window has not closed - status is a clock reading", () => {
    const stale = row("stale", {
      status: "done",
      startsAt: "2026-09-10T11:00:00.000Z",
      endsAt: "2026-09-10T15:00:00.000Z",
    })
    expect(hostedEventStatus(stale, now)).toBe("active")
    expect(nextUpEvent([stale], now)?.event.id).toBe("stale")
  })

  it("reads the phase of a hosted row the same way the shared clock does", () => {
    expect(hostedEventPhase(row("a", { status: "cancelled" }), now)).toBe("cancelled")
    expect(hostedEventPhase(row("b", { startsAt: "2026-09-10T13:00:00.000Z" }), now)).toBe("live")
    expect(hostedEventPhase(row("c"), now)).toBe("upcoming")
  })

  it("finds a LIVE event in the past window, which is where the server puts it", () => {
    const upcomingWindow = [row("soon", { startsAt: "2026-09-14T09:00:00.000Z" })]
    const pastWindow = [
      row("live", { startsAt: "2026-09-10T11:00:00.000Z", endsAt: "2026-09-10T15:00:00.000Z" }),
      row("finished", { startsAt: "2026-09-08T17:00:00.000Z", endsAt: "2026-09-08T21:00:00.000Z" }),
    ]
    expect(nextUpEvent(upcomingWindow, now)?.event.id).toBe("soon")
    const both = nextUpEvent([...upcomingWindow, ...pastWindow], now)
    expect(both?.event.id).toBe("live")
    expect(both?.phase).toBe("live")
  })

  it("still refuses a finished past row, however recent", () => {
    const justDone = row("done", {
      startsAt: "2026-09-10T08:00:00.000Z",
      endsAt: "2026-09-10T12:00:00.000Z",
    })
    expect(nextUpEvent([justDone], now)).toBeNull()
    expect(nextUpEvent([justDone, row("soon", { startsAt: "2026-09-14T09:00:00.000Z" })], now)?.event.id).toBe(
      "soon",
    )
  })

  it("is fed BOTH windows by the dashboard body, not just the upcoming one", () => {
    const body = source("../../EventDashboardBody.tsx")
    expect(body).toContain('useMyHostedEvents("upcoming", activeOrgId)')
    expect(body).toContain('useMyHostedEvents("past", activeOrgId)')
    expect(body).toMatch(/<HostedEventsSection\s+upcoming=\{upcoming\}\s+past=\{past\}/)
    expect(source("../HostedEventsSection.tsx")).toContain(
      'live={hostedEventPhase(event, now) === "live"}',
    )
  })

  it("reads the portfolio counters off the first page only", () => {
    const kpis = { eventsHosted: 9, upcomingEvents: 2, totalRegistrations: 40, totalCheckedIn: 31 }
    expect(portfolioKpis([{ items: [], nextCursor: null, kpis }])).toEqual(kpis)
    expect(portfolioKpis([{ items: [], nextCursor: null }])).toBeNull()
    expect(portfolioKpis(undefined)).toBeNull()
  })
})

describe("impact", () => {
  const rate = (value: number | null) => ({
    value,
    numerator: value === null ? null : 10,
    denominator: value === null ? null : 20,
    suppressed: value === null,
  })

  const analytics = (over: Partial<HostedEventsAnalyticsResponse> = {}): HostedEventsAnalyticsResponse => ({
    generatedAt: "2026-09-10T12:00:00.000Z",
    range: "all",
    k: 5,
    totals: { events: 6, registrations: 120, checkIns: 90, uniqueAttendees: 79 },
    series: [],
    byEvent: { panelSuppressed: false, rows: [] },
    repeatAttendance: rate(0.15),
    averageCheckInRate: rate(0.82),
    bestDayTime: null,
    topVolunteers: [],
    totalHours: 1284,
    volunteersCredited: 62,
    ...over,
  })

  it("has nothing to say before anyone has turned up", () => {
    expect(impactModel(undefined)).toBeNull()
    expect(
      impactModel(
        analytics({ totals: { events: 1, registrations: 0, checkIns: 0, uniqueAttendees: 0 } }),
      ),
    ).toBeNull()
  })

  it("leads with credited hours when there are any", () => {
    const model = impactModel(analytics())
    expect(model?.hero).toEqual({ value: 1284, unit: "hours" })
    expect(model?.volunteersCredited).toBe(62)
    expect(model?.uniqueAttendees).toBe(79)
    expect(model?.events).toBe(6)
  })

  it("falls back to the volunteer head-count when no hours are credited yet", () => {
    const model = impactModel(analytics({ totalHours: 0, volunteersCredited: 0 }))
    expect(model?.hero).toEqual({ value: 79, unit: "volunteers" })
  })

  it("reads a payload without the hours fields", () => {
    const legacy = analytics()
    delete (legacy as { totalHours?: number }).totalHours
    delete (legacy as { volunteersCredited?: number }).volunteersCredited
    const model = impactModel(legacy)
    expect(model?.hero.unit).toBe("volunteers")
    expect(model?.volunteersCredited).toBeNull()
  })

  it("only claims a turnout rate once somebody registered", () => {
    expect(impactModel(analytics())?.showedUp).toBe(0.82)
    expect(
      impactModel(
        analytics({ totals: { events: 6, registrations: 0, checkIns: 0, uniqueAttendees: 79 } }),
      )?.showedUp,
    ).toBeNull()
  })

  it("only claims a came-back rate from the second event on", () => {
    expect(impactModel(analytics())?.cameBack).toBe(0.15)
    expect(
      impactModel(
        analytics({ totals: { events: 1, registrations: 10, checkIns: 8, uniqueAttendees: 8 } }),
      )?.cameBack,
    ).toBeNull()
  })
})

const dashboardRowSource = (): string => source("../HostedEventRow.tsx")

describe("first event and past rows", () => {
  const now = new Date("2026-09-10T12:00:00.000Z")
  it("teaches only a host who has hosted nothing and has nothing coming", () => {
    const kpis = { eventsHosted: 0, upcomingEvents: 0, totalRegistrations: 0, totalCheckedIn: 0 }
    expect(firstEventState(kpis, [])).toBe(true)
    expect(firstEventState(kpis, [row("soon")])).toBe(false)
    expect(firstEventState({ ...kpis, eventsHosted: 2 }, [])).toBe(false)
    expect(firstEventState(null, [])).toBe(false)
  })

  it("prints turnout once anyone registered and hours once anyone was credited", () => {
    expect(pastRowMeta(row("a", { registeredCount: 38, checkedInCount: 31, hoursCredited: 62 })))
      .toEqual({ cancelled: false, showedUp: true, hoursToken: "hours" })
  })

  it("calls out a finished event whose hours nobody logged", () => {
    expect(pastRowMeta(row("b", { registeredCount: 8, checkedInCount: 6, hoursCredited: 0 })))
      .toEqual({ cancelled: false, showedUp: true, hoursToken: "not_logged" })
  })

  it("says nothing about hours for an event nobody checked in to", () => {
    expect(pastRowMeta(row("c", { registeredCount: 0, checkedInCount: 0 }))).toEqual({
      cancelled: false,
      showedUp: false,
      hoursToken: null,
    })
  })

  it("says a cancelled event was cancelled instead of counting a turnout it never had", () => {
    expect(
      pastRowMeta(
        row("d", { status: "cancelled", registeredCount: 6, checkedInCount: 0, hoursCredited: 0 }),
      ),
    ).toEqual({ cancelled: true, showedUp: false, hoursToken: null })
  })

  it("keeps the cancelled token off a completed event that simply had no arrivals", () => {
    expect(pastRowMeta(row("e", { status: "done", registeredCount: 6, checkedInCount: 0 })))
      .toEqual({ cancelled: false, showedUp: true, hoursToken: null })
  })

  it("prints the cancelled token in the past row instead of the showed-up and hours ones", () => {
    const facts = hostedEventFacts(
      row("d", { status: "cancelled", registeredCount: 6, checkedInCount: 4, hoursCredited: 9 }),
      "past",
      now,
    )
    expect(facts.lead).toEqual({ key: "event-dashboard:events.meta_cancelled" })
    expect(facts.leadTone).toBe("danger")
    expect(facts.fact).toBeNull()
    expect(dashboardRowSource()).toContain("leadTone={facts.leadTone}")
  })
})

describe("the host's part, before and after the event", () => {
  const now = new Date("2026-09-10T12:00:00.000Z")

  it("says Hosting in green on an upcoming row and Hosted once it is past, never live after the end", () => {
    const upcoming = hostedEventFacts(row("u", { myRole: "organizer" }), "upcoming", now)
    expect(upcoming.lead).toEqual({ key: "event-dashboard:events.role_hosting" })
    expect(upcoming.leadTone).toBe("success")
    const past = hostedEventFacts(row("p", { myRole: "organizer", status: "done" }), "past", now)
    expect(past.lead).toEqual({ key: "profile-view:events.role_hosted" })
    expect(past.leadTone).toBe("success")
  })
})

describe("portfolio surface", () => {
  const now = new Date("2026-09-10T12:00:00.000Z")
  const dashboardSource = (file: string): string => source(`../${file}`)

  it("ships no KPI strip, sparkline, portfolio stats or top-events card", () => {
    expect(existsSync(new URL("../KpiStrip.tsx", import.meta.url))).toBe(false)
    expect(existsSync(new URL("../Sparkline.tsx", import.meta.url))).toBe(false)
    expect(existsSync(new URL("../PortfolioStats.tsx", import.meta.url))).toBe(false)
    expect(existsSync(new URL("../TopEventsCard.tsx", import.meta.url))).toBe(false)
  })

  it("keeps one primary fill on the page, the first-event call to action", () => {
    const primaries = (src: string) => src.match(/<Button\b(?![^>]*\bvariant=)/g) ?? []
    for (const file of [...DASHBOARD_PAGE_FILES, "../HostedEventRow.tsx", "../FirstEventCard.tsx"]) {
      expect(primaries(source(file)), file).toHaveLength(0)
    }
    expect(dashboardSource("FirstEventCard.tsx")).toContain('cta={{ label: t("first_event.cta"), onPress: onCreate }}')
  })

  it("leaves no bloom selection fill anywhere under the dashboard", () => {
    expect(DASHBOARD_FILES.length).toBeGreaterThan(DASHBOARD_PAGE_FILES.length)
    for (const file of DASHBOARD_FILES) {
      expect(readFileSync(file, "utf8"), file.pathname).not.toContain("brand.bloom")
      expect(readFileSync(file, "utf8"), file.pathname).not.toContain('"#')
    }
  })

  it("lists upcoming then the recent past as one page, with no window switch", () => {
    const page = DASHBOARD_PAGE_FILES.map(source).join("\n")
    expect(page).not.toContain("<SegmentedControl")
    expect(page).not.toContain("SegmentedRow")
    const section = dashboardSource("HostedEventsSection.tsx")
    expect(section.indexOf('t("events.upcoming")')).toBeGreaterThan(-1)
    expect(section.indexOf('t("events.upcoming")')).toBeLessThan(section.indexOf('t("events.past")'))
    expect(section).toContain("const PAST_PREVIEW = 3")
    expect(section).toContain("pastRows.slice(0, PAST_PREVIEW)")
    expect(source("../../EventDashboardBody.tsx")).toContain("<HostedEventsSection")
  })

  it("drops the tab and range state the page no longer owns", () => {
    const store = source("../dashboardStore.ts")
    expect(store).not.toContain("setTab")
    expect(store).not.toContain("setRange")
    expect(store).not.toContain("broadcastPreset")
  })

  it("reads the portfolio counters only to decide whether to teach a first event", () => {
    const body = source("../../EventDashboardBody.tsx")
    expect(body).toContain("portfolioKpis(upcoming.data?.pages)")
    expect(body).toContain("firstEventState(kpis, upcomingEvents)")
    expect(body).toContain("<FirstEventCard")
    for (const gone of ["ImpactCard", "TopVolunteersCard", "NextUpCard", "AnalyticsCarouselCard"]) {
      expect(body, gone).not.toContain(gone)
      expect(existsSync(new URL(`../${gone}.tsx`, import.meta.url)), gone).toBe(false)
    }
    expect(body).not.toContain("useHostedEventsAnalytics")
  })

  it("demotes create-event to secondary", () => {
    expect(dashboardSource("DashboardHeader.tsx")).toMatch(
      /<Button\s+variant="secondary"\s+size="compact"\s+icon=\{iconMap\.Plus\}\s+label=\{t\("create\.short"\)\}/,
    )
  })

  it("keeps the team on the shared person and list rows, and leaves donation editing to the org page", () => {
    for (const file of DASHBOARD_PAGE_FILES) {
      expect(source(file), file).not.toContain("DonationLinkRow")
    }
    const team = dashboardSource("CollaboratorsSection.tsx")
    expect(team).toContain("<SectionHeader")
    expect(team).toContain("<PersonRow")
    expect(team).toContain("<ListRow")
    expect(team).not.toContain("DonationLinkRow")
  })

  it("names every string the dashboard reads, in all four locales", () => {
    const files = [...DASHBOARD_FILES, new URL("../../../../data/hostedEventFacts.ts", import.meta.url)]
    const keys = new Set<string>()
    for (const file of files) {
      const src = readFileSync(file, "utf8")
      for (const m of src.matchAll(/\bt\("([a-z_]+\.[a-z0-9_]+)"/g)) keys.add(m[1]!)
      for (const m of src.matchAll(/"event-dashboard:([a-z_]+\.[a-z0-9_]+)"/g)) keys.add(m[1]!)
    }
    for (const expected of ["events.upcoming", "events.past", "events.meta_now", "numbers.row", "first_event.cta"]) {
      expect(keys, expected).toContain(expected)
    }
    for (const lng of ["en", "es", "de", "ko"]) {
      const cat = catalog(lng, "event-dashboard") as Record<string, Record<string, string>>
      for (const key of keys) {
        const [section, leaf] = key.split(".") as [string, string]
        expect(cat[section]?.[leaf], `${lng} ${key}`).toBeTruthy()
      }
    }
  })

  it("retires the strings the redesign deleted, in all four locales", () => {
    for (const lng of ["en", "es", "de", "ko"]) {
      const cat = catalog(lng, "event-dashboard") as Record<string, Record<string, string> | undefined>
      expect(cat.tabs).toBeUndefined()
      expect(cat.org_picker).toBeUndefined()
      expect(cat.kpi).toBeUndefined()
      expect(cat.top_events).toBeUndefined()
      expect(cat.range?.all).toBeUndefined()
      expect(cat.next_up?.empty_title).toBeUndefined()
      expect(cat.next_up?.check_in).toBeUndefined()
      expect(cat.next_up?.check_in_a11y).toBeUndefined()
      expect(cat.next_up?.message).toBeUndefined()
      expect(cat.next_up?.message_a11y).toBeUndefined()
      expect(cat.next_up?.share).toBeUndefined()
      expect(cat.events?.empty_past_title).toBeUndefined()
      expect(cat.attention).toBeUndefined()
    }
  })

  it("shows an underway row as running now, counting check-ins against sign-ups", () => {
    const underway = row("live", {
      startsAt: "2026-09-10T11:00:00.000Z",
      endsAt: "2026-09-10T15:00:00.000Z",
      registeredCount: 12,
      checkedInCount: 5,
    })
    const facts = hostedEventFacts(underway, "upcoming", now)
    expect(facts.lead).toEqual({ key: "event-dashboard:events.meta_now" })
    expect(facts.leadTone).toBe("default")
    expect(facts.fact).toEqual({
      key: "event-dashboard:events.meta_checked_in",
      values: { checkedIn: 5, registered: 12 },
    })
    expect(dashboardRowSource()).toContain('const canCheckIn = live && hasHostCapability(event, "check_in")')
  })

  it("drops the needs-attention card, and leaves invitations to the profile", () => {
    for (const file of DASHBOARD_PAGE_FILES) {
      const body = source(file)
      expect(body, file).not.toContain("AttentionCard")
      expect(body, file).not.toContain("attentionRows")
      expect(body, file).not.toContain("host-log-hours")
      expect(body, file).not.toContain("Invite")
      expect(body, file).not.toContain("invite")
    }
    expect(existsSync(new URL("../AttentionCard.tsx", import.meta.url))).toBe(false)
    expect(existsSync(new URL("../InvitationsCard.tsx", import.meta.url))).toBe(false)
    expect(existsSync(new URL("../InviteRows.tsx", import.meta.url))).toBe(false)
  })

  it("moves the numbers one row away, onto the analytics screen", () => {
    const body = source("../../EventDashboardBody.tsx")
    expect(body).toContain('title={t("numbers.row")}')
    expect(body).toContain('push({ kind: "host-analytics" })')
    expect(body).not.toContain("analyticsFocus")
    expect(body).not.toContain("analytics.for_event")
    expect(body).not.toContain("useHostAnalyticsSummary")
  })

  it("routes into host tools from the row's menu, when the model offers it", () => {
    const row = dashboardRowSource()
    expect(row).toMatch(/\{ flag: "hostTools", key: "host-tools", label: t\("events\.host_tools"\)[^}]*action: onHostTools \}/)
    expect(row).toContain(".filter((entry) => actions[entry.flag])")
    expect(dashboardSource("HostedEventsSection.tsx")).toContain("onHostTools={nav.onHostTools}")
    expect(dashboardNavSource()).toContain("openHostDashboard({ eventId: event.id })")
  })

  it("opens the event page when the row is pressed", () => {
    const row = dashboardRowSource()
    expect(row).toContain("const open = useCallback(() => onOpen(event), [event, onOpen])")
    expect(row).toMatch(/<EventRowFrame\s+onPress=\{open\}/)
    expect(dashboardSource("HostedEventsSection.tsx")).toContain("onOpen={nav.onOpenEvent}")
    expect(dashboardNavSource()).toContain('push({ kind: "cleanup", id: event.id, title: event.title })')
  })

  it("keeps the row's lead, time and fact audible by folding them into its label", () => {
    expect(dashboardRowSource()).toContain(
      "accessibilityLabel={[event.title, lead, time, fact].filter(Boolean).join(\", \")}",
    )
  })

  it("puts check-in on a live row and the action menu on every other one", () => {
    const row = dashboardRowSource()
    expect(row).toMatch(/canCheckIn \?\s*\(\s*<Button[\s\S]*?onPress=\{checkIn\}[\s\S]*?\) : hasMenu \?/)
    expect(row).toContain('accessibilityLabel={t("events.check_in_a11y", { title: event.title })}')
    expect(row).toContain('accessibilityLabel={t("events.actions_a11y", { title: event.title })}')
    expect(source("../dashboardModel.ts")).not.toContain("nextUpCta")
    expect(dashboardNavSource()).toContain('push({ kind: "host-checkin", id: event.id })')
  })

  it("leaves sharing to host tools, now that the next-up card is gone", () => {
    expect(dashboardRowSource()).not.toContain("Share")
    expect(source("../../HostModeBody.tsx")).toContain("shareLink({ title: shareTitle, path: sharePath })")
  })

  it("reaches the row body before its trailing action on a web tab sweep", () => {
    const row = dashboardRowSource()
    expect(row.indexOf("onPress={open}")).toBeGreaterThan(-1)
    expect(row.indexOf("onPress={open}")).toBeLessThan(row.indexOf("onPress={checkIn}"))
    expect(row.indexOf("onPress={checkIn}")).toBeLessThan(row.indexOf("onPress={openMenu}"))
  })

  it("keeps the trailing action OUTSIDE the row's face", () => {
    const row = dashboardRowSource()
    const face = row.slice(row.indexOf("<EventFaceLines"), row.indexOf("</EventRowFrame>"))
    expect(face).not.toContain("<Button")
    expect(face).not.toContain("<IconButton")
    expect(face).not.toContain("onPress=")
  })

  it("draws its face with the shared event row, not a dashboard-only copy", () => {
    const row = dashboardRowSource()
    expect(row).toContain('import { EventFaceLines, EventRowFrame } from "../../EventRow"')
    expect(row).toContain("hostedEventFacts(event, eventWindow, now)")
    expect(existsSync(new URL("../NextUpCard.tsx", import.meta.url))).toBe(false)
  })

  it("ticks the dashboard clock off the shared hook instead of reading it mid-render", () => {
    const body = source("../../EventDashboardBody.tsx")
    expect(body).toContain("const nowMs = useNow(NOW_TICK_MS, { boundaryAt })")
    expect(body).not.toContain("const now = new Date()")
  })

  it("re-reads the soonest boundary each tick, so a later one still schedules a refresh", () => {
    const body = source("../../EventDashboardBody.tsx")
    expect(body).toContain("const boundaryAt = soonestBoundary(upcomingEvents, Date.now())")
    expect(body).not.toMatch(/useMemo\(\(\) => soonestBoundary\([^)]*\), \[upcomingEvents\]\)/)
    expect(body).toContain("function soonestBoundary(events: readonly HostedEventDTO[], at: number)")
  })
})
