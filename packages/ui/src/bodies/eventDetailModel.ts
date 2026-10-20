export type EventStatusTone = "cancelled" | "ended" | "live"

export interface EventStatusPart {
  /** An `event-detail` key. */
  key: string
  vars?: Record<string, string | number>
}

export interface EventStatusLine extends EventStatusPart {
  tone: EventStatusTone
  /** The viewer is in: the line carries a check, so "am I in?" is answered at a glance. */
  going: boolean
  /** A second fact after a middot: the slot you hold, your spots, your place in line. */
  detail: EventStatusPart | null
}

export interface EventStatusInput {
  isCancelled: boolean
  isDone: boolean
  /** Started and not ended. */
  isUnderway: boolean
  isOrganizer: boolean
  isCohost: boolean
  going: boolean
  /** The slot the viewer holds, if any. */
  slotTitle: string | null
  /** The event has slots, so a member without one has something left to do. */
  hasSlots: boolean
  /** A ticketed registration: how many spots it holds, and its place on the waitlist when it waits. */
  registration: { seats: number; waitlistPosition: number | null; type: string | null } | null
}

/**
 * The one status line under the event title: the event's own lifecycle first (a cancelled or ended event
 * says so even to its host), then the viewer's part in it, so the page answers "is it on, and am I in?"
 * before anything else.
 */
export function eventStatusLine(input: EventStatusInput): EventStatusLine | null {
  if (input.isCancelled) return { key: "status.cancelled", tone: "cancelled", going: false, detail: null }
  if (input.isDone) {
    return {
      key: "status.ended",
      tone: "ended",
      going: false,
      detail: input.going && input.slotTitle ? { key: "status.you_held", vars: { slot: input.slotTitle } } : null,
    }
  }
  const hosting = input.isOrganizer ? "status.hosting" : input.isCohost ? "status.cohosting" : null
  if (input.isUnderway) {
    const viewer: EventStatusPart | null = hosting
      ? { key: hosting }
      : input.going
        ? { key: "status.going" }
        : null
    return { key: "status.now", tone: "live", going: false, detail: viewer }
  }
  if (hosting) return { key: hosting, tone: "live", going: false, detail: null }
  const waitlistPosition = input.registration?.waitlistPosition ?? null
  if (waitlistPosition !== null) {
    return {
      key: "status.waitlisted",
      tone: "live",
      going: false,
      detail: { key: "status.waitlist_position", vars: { position: waitlistPosition } },
    }
  }
  if (!input.going) return null
  const detail: EventStatusPart | null = input.slotTitle
    ? { key: "status.slot", vars: { slot: input.slotTitle } }
    : input.registration
      ? input.registration.type
        ? { key: "status.spots_as", vars: { count: input.registration.seats, type: input.registration.type } }
        : { key: "status.spots", vars: { count: input.registration.seats } }
      : input.hasSlots
        ? { key: "status.no_slot" }
        : null
  return { key: "status.going", tone: "live", going: true, detail }
}
