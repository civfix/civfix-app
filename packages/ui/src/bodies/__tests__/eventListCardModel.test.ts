import { describe, expect, it } from "vitest"
import type { CleanupDTO } from "@civfix/contract"
import en from "../../i18n/locales/en/profile-view.json"
import { eventCardLead, eventRoleKey, eventTakesRsvp } from "../eventListCardModel"

const VIEWER = "viewer-1"

function event(
  over: { organizerId?: string; joined?: boolean; status?: CleanupDTO["status"] } = {},
): Pick<CleanupDTO, "organizer" | "joined" | "status"> {
  return {
    organizer: { id: over.organizerId ?? "host-1" } as CleanupDTO["organizer"],
    joined: over.joined ?? false,
    status: over.status ?? "upcoming",
  }
}

describe("the RSVP pill on an event card", () => {
  it("is offered while the viewer can still sign up or back out", () => {
    expect(eventTakesRsvp(event(), VIEWER, false)).toBe(true)
    expect(eventTakesRsvp(event({ joined: true }), VIEWER, false)).toBe(true)
    expect(eventTakesRsvp(event(), null, false)).toBe(true)
  })

  it("is hidden on an event the viewer hosts", () => {
    expect(eventTakesRsvp(event({ organizerId: VIEWER }), VIEWER, false)).toBe(false)
  })

  it("is hidden once the event ended, and on a cancelled one", () => {
    expect(eventTakesRsvp(event({ joined: true }), VIEWER, true)).toBe(false)
    expect(eventTakesRsvp(event({ status: "cancelled" }), VIEWER, false)).toBe(false)
  })
})

describe("the viewer's part in an event", () => {
  it("prefers hosting over going, in the past tense once it ended", () => {
    expect(eventRoleKey(event({ organizerId: VIEWER, joined: true }), VIEWER, false)).toBe(
      "events.role_hosting",
    )
    expect(eventRoleKey(event({ organizerId: VIEWER }), VIEWER, true)).toBe("events.role_hosted")
    expect(eventRoleKey(event({ joined: true }), VIEWER, false)).toBe("events.role_going")
    expect(eventRoleKey(event({ joined: true }), VIEWER, true)).toBe("events.role_went")
  })

  it("is nothing for a guest or a viewer with no part in it", () => {
    expect(eventRoleKey(event(), VIEWER, false)).toBeNull()
    expect(eventRoleKey(event({ organizerId: VIEWER }), null, false)).toBeNull()
  })

  it("has a word in the catalog for every part", () => {
    for (const key of ["role_hosting", "role_hosted", "role_going", "role_went"] as const) {
      expect(en.events[key], key).toBeTruthy()
    }
  })
})

describe("what leads the card's info line", () => {
  it("says Cancelled over any part the viewer had in it", () => {
    expect(eventCardLead(event({ status: "cancelled", joined: true }), VIEWER, false)).toEqual({
      kind: "cancelled",
    })
    expect(
      eventCardLead(event({ status: "cancelled", organizerId: VIEWER }), VIEWER, true),
    ).toEqual({ kind: "cancelled" })
  })

  it("drops Going while the Going pill beside it already says so", () => {
    expect(eventCardLead(event({ joined: true }), VIEWER, false)).toBeNull()
  })

  it("names the part the pill cannot: Hosting, and Went or Hosted once it ended", () => {
    expect(eventCardLead(event({ organizerId: VIEWER }), VIEWER, false)).toEqual({
      kind: "role",
      key: "events.role_hosting",
    })
    expect(eventCardLead(event({ joined: true }), VIEWER, true)).toEqual({
      kind: "role",
      key: "events.role_went",
    })
    expect(eventCardLead(event({ organizerId: VIEWER }), VIEWER, true)).toEqual({
      kind: "role",
      key: "events.role_hosted",
    })
  })

  it("leads with nothing for an event the viewer has no part in", () => {
    expect(eventCardLead(event(), VIEWER, false)).toBeNull()
    expect(eventCardLead(event(), VIEWER, true)).toBeNull()
  })
})
