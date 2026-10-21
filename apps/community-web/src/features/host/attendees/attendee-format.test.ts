import { describe, expect, it } from "vitest"
import type { EventRegistrationDTO } from "@civfix/contract"

import { attendeeRowFacts, attendeeSpotCount } from "./attendee-format"

function registration(over: Partial<EventRegistrationDTO> = {}): EventRegistrationDTO {
  return { partySize: 3, seatCount: 2, ticketTypeName: null, ...over } as EventRegistrationDTO
}

const spots = (count: number) => (count === 1 ? "1 spot" : `${count} spots`)

describe("attendeeRowFacts", () => {
  it("says nothing for an empty ticket, never a dash, and the spots in words", () => {
    expect(attendeeRowFacts(registration({ seatCount: 1 }), false, spots)).toEqual(["1 spot"])
    expect(attendeeRowFacts(registration({ ticketTypeName: "  " }), false, spots)).toEqual(["2 spots"])
  })

  it("leads with the ticket when there is one", () => {
    expect(attendeeRowFacts(registration({ ticketTypeName: "Crew lead" }), false, spots)).toEqual([
      "Crew lead",
      "2 spots",
    ])
  })

  it("counts a waitlist entry by its party size, since it holds no seats yet", () => {
    expect(attendeeSpotCount(registration(), true)).toBe(3)
    expect(attendeeRowFacts(registration(), true, spots)).toEqual(["3 spots"])
  })
})
