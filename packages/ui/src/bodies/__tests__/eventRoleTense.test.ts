import { describe, expect, it } from "vitest"
import { eventRoleKey, eventTakesRsvp } from "../EventRow"

const VIEWER = "u-viewer"
const hosted = { organizer: { id: VIEWER }, joined: true, status: "upcoming" as const }
const joined = { organizer: { id: "u-host" }, joined: true, status: "upcoming" as const }
const other = { organizer: { id: "u-host" }, joined: false, status: "upcoming" as const }

// An ended event must never read live: every card that lists one (chat info, announcements, profiles, search)
// says what the viewer did, not what they are doing, and offers no RSVP.
describe("an event card after the event ends", () => {
  it("says Hosted and Went instead of Hosting and Going", () => {
    expect(eventRoleKey(hosted as never, VIEWER, false)).toBe("events.role_hosting")
    expect(eventRoleKey(hosted as never, VIEWER, true)).toBe("events.role_hosted")
    expect(eventRoleKey(joined as never, VIEWER, false)).toBe("events.role_going")
    expect(eventRoleKey(joined as never, VIEWER, true)).toBe("events.role_went")
    expect(eventRoleKey(other as never, VIEWER, true)).toBeNull()
  })

  it("drops the RSVP pill once it ended, for the host and on a cancelled event", () => {
    expect(eventTakesRsvp(joined as never, VIEWER, false)).toBe(true)
    expect(eventTakesRsvp(joined as never, VIEWER, true)).toBe(false)
    expect(eventTakesRsvp(other as never, null, true)).toBe(false)
    expect(eventTakesRsvp(hosted as never, VIEWER, false)).toBe(false)
    expect(eventTakesRsvp({ ...other, status: "cancelled" } as never, VIEWER, false)).toBe(false)
  })
})
