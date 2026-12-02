import type { CleanupDTO } from "@civfix/contract"

export type EventRoleKey =
  "events.role_hosting" | "events.role_hosted" | "events.role_going" | "events.role_went"

type RoleInput = Pick<CleanupDTO, "organizer" | "joined">

/** The viewer's part in an event: hosting beats going, in the past tense once it ended. */
export function eventRoleKey(
  cleanup: RoleInput,
  viewerId: string | null,
  ended: boolean,
): EventRoleKey | null {
  if (viewerId && cleanup.organizer.id === viewerId) {
    return ended ? "events.role_hosted" : "events.role_hosting"
  }
  if (!cleanup.joined) return null
  return ended ? "events.role_went" : "events.role_going"
}

/** A card offers the RSVP pill only while the viewer can still act on it. */
export function eventTakesRsvp(
  cleanup: Pick<CleanupDTO, "organizer" | "status">,
  viewerId: string | null,
  ended: boolean,
): boolean {
  const hosts = !!viewerId && cleanup.organizer.id === viewerId
  return !hosts && !ended && cleanup.status !== "cancelled"
}

export type EventCardLead = { kind: "cancelled" } | { kind: "role"; key: EventRoleKey } | null

/**
 * What leads a card's info line: "Cancelled" outranks any part the viewer had in it, and "Going" is dropped
 * while the Going pill beside it already says so.
 */
export function eventCardLead(
  cleanup: RoleInput & Pick<CleanupDTO, "status">,
  viewerId: string | null,
  ended: boolean,
): EventCardLead {
  if (cleanup.status === "cancelled") return { kind: "cancelled" }
  const key = eventRoleKey(cleanup, viewerId, ended)
  if (!key) return null
  if (key === "events.role_going" && eventTakesRsvp(cleanup, viewerId, ended)) return null
  return { kind: "role", key }
}
