import { describe, expect, it } from "vitest"
import { eventStatusLine, type EventStatusInput } from "../eventDetailModel"

const base: EventStatusInput = {
  isCancelled: false,
  isDone: false,
  isUnderway: false,
  isOrganizer: false,
  isCohost: false,
  going: false,
  slotTitle: null,
  hasSlots: true,
  registration: null,
}

describe("eventStatusLine", () => {
  it("says nothing for a live event the viewer has no part in", () => {
    expect(eventStatusLine(base)).toBeNull()
  })

  it("names the viewer's hosting role on a live event", () => {
    expect(eventStatusLine({ ...base, isOrganizer: true })?.key).toBe("status.hosting")
    expect(eventStatusLine({ ...base, isCohost: true })?.key).toBe("status.cohosting")
  })

  it("answers 'am I in?' with the slot, the spots or what is left to do", () => {
    expect(eventStatusLine({ ...base, going: true, slotTitle: "Shoreline team" })).toEqual({
      key: "status.going",
      tone: "live",
      going: true,
      detail: { key: "status.slot", vars: { slot: "Shoreline team" } },
    })
    expect(eventStatusLine({ ...base, going: true })?.detail).toEqual({ key: "status.no_slot" })
    expect(eventStatusLine({ ...base, going: true, hasSlots: false })?.detail).toBeNull()
    expect(
      eventStatusLine({
        ...base,
        going: true,
        hasSlots: false,
        registration: { seats: 2, waitlistPosition: null, type: null },
      })?.detail,
    ).toEqual({ key: "status.spots", vars: { count: 2 } })
    expect(
      eventStatusLine({
        ...base,
        going: true,
        registration: { seats: 2, waitlistPosition: null, type: "Volunteer" },
      })?.detail,
    ).toEqual({ key: "status.spots_as", vars: { count: 2, type: "Volunteer" } })
  })

  it("puts a waitlisted registration in line instead of going", () => {
    const line = eventStatusLine({ ...base, registration: { seats: 1, waitlistPosition: 3, type: null } })
    expect(line?.key).toBe("status.waitlisted")
    expect(line?.going).toBe(false)
    expect(line?.detail).toEqual({ key: "status.waitlist_position", vars: { position: 3 } })
  })

  it("leads with the lifecycle while the event runs", () => {
    const line = eventStatusLine({ ...base, isUnderway: true, going: true, slotTitle: "Shoreline team" })
    expect(line?.key).toBe("status.now")
    expect(line?.detail).toEqual({ key: "status.going" })
  })

  it("lets the event's lifecycle outrank the viewer's role", () => {
    expect(eventStatusLine({ ...base, isCancelled: true, isOrganizer: true })?.key).toBe("status.cancelled")
    expect(eventStatusLine({ ...base, isDone: true, isCohost: true })?.key).toBe("status.ended")
    expect(eventStatusLine({ ...base, isCancelled: true, isDone: true })?.key).toBe("status.cancelled")
  })
})
