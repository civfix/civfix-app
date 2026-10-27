import type { HostedEventDTO } from "@civfix/contract"
import { deriveCleanupStatus } from "@civfix/contract/host"

/** A namespaced catalog key and its values, for the caller's `t`. */
export interface HostedEventText {
  key: string
  values?: Record<string, number | string>
}

export interface HostedEventFacts {
  /** The host's part in the event, or that it is running or cancelled; null for a plain upcoming row. */
  lead: HostedEventText | null
  /** The host's part reads in the sign-up green, as on every event card; a cancelled event in danger. */
  leadTone: "default" | "danger" | "success"
  /** The one number the list is read for: sign-ups before, check-ins during, attendance and hours after. */
  fact: HostedEventText | null
  /** Credited hours, unformatted: the caller formats them with the app's one hours formatter. */
  hours: number | null
}

/**
 * What an "Events you host" row says, shared by the app's row (`HostedEventFace`, the event row's drawing) and the console's DOM mirror
 * (`ConsoleEventRow`) so the two lists cannot drift. Keys are in `event-dashboard` and `enums`.
 */
export function hostedEventFacts(event: HostedEventDTO, window: "upcoming" | "past", now: Date): HostedEventFacts {
  const cancelled = event.status === "cancelled"
  const underway =
    deriveCleanupStatus(
      { status: event.status, scheduledAt: event.startsAt, endsAt: event.endsAt ?? null },
      now.getTime(),
    ) === "active"
  const lead: HostedEventText | null = cancelled
    ? { key: "event-dashboard:events.meta_cancelled" }
    : underway
      ? { key: "event-dashboard:events.meta_now" }
      : event.myRole === "organizer"
        ? { key: window === "past" ? "profile-view:events.role_hosted" : "event-dashboard:events.role_hosting" }
        : event.myRole
          ? { key: `enums:cleanupMemberRole.${event.myRole}` }
          : null
  const leadTone = cancelled ? "danger" : lead && !underway ? "success" : "default"

  const credited = event.hoursCredited ?? 0
  const counts = { checkedIn: event.checkedInCount, registered: event.registeredCount }
  let fact: HostedEventText | null
  if (window === "past") {
    fact = cancelled
      ? null
      : credited > 0
        ? { key: "event-dashboard:events.meta_hours" }
        : event.checkedInCount > 0
          ? { key: "event-dashboard:events.meta_hours_not_logged" }
          : event.registeredCount > 0
            ? { key: "event-dashboard:events.meta_showed_up", values: counts }
            : null
  } else if (underway) {
    fact = { key: "event-dashboard:events.meta_checked_in", values: counts }
  } else if (event.capacity != null) {
    fact = {
      key: "event-dashboard:events.meta_capacity",
      values: { registered: event.registeredCount, capacity: event.capacity },
    }
  } else {
    fact = { key: "event-dashboard:events.meta_signed_up", values: { count: event.registeredCount } }
  }
  return { lead, leadTone, fact, hours: credited > 0 ? credited : null }
}
