import type { EventRegistrationDTO } from "@civfix/contract"

/** A waitlist entry has no seats yet; its party size is the spots it is waiting for. */
export function attendeeSpotCount(row: EventRegistrationDTO, waitlistView: boolean): number {
  return waitlistView ? row.partySize : row.seatCount
}

/**
 * The phone row's facts, as the app's roster row says them: the ticket only when there is one (an empty
 * ticket is said by nothing, never a "-"), then the spots in words ("2 spots"), never a bare number.
 */
export function attendeeRowFacts(
  row: EventRegistrationDTO,
  waitlistView: boolean,
  spots: (count: number) => string,
): string[] {
  const ticket = row.ticketTypeName?.trim()
  return [ticket ? ticket : null, spots(attendeeSpotCount(row, waitlistView))].filter(
    (part): part is string => part !== null,
  )
}
