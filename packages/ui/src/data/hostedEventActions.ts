import type { HostedEventDTO } from "@civfix/contract"
import { deriveCleanupStatus } from "@civfix/contract/host"
import { hasHostCapability } from "./hooks/host"

export interface HostedEventActions {
  hostTools: boolean
  chat: boolean
  announce: boolean
  duplicate: boolean
  edit: boolean
}

/**
 * Which actions an "Events you host" row offers, shared by the app's row menu and the console's, so the two
 * lists cannot offer different things for one event.
 */
export function hostedEventActions(event: HostedEventDTO, now: Date): HostedEventActions {
  const manage = hasHostCapability(event, "manage_event")
  const status = deriveCleanupStatus(
    { status: event.status, scheduledAt: event.startsAt, endsAt: event.endsAt ?? null },
    now.getTime(),
  )
  return {
    hostTools: manage || hasHostCapability(event, "view_roster"),
    chat: status !== "cancelled",
    announce: hasHostCapability(event, "broadcast") && status !== "cancelled",
    duplicate: manage,
    edit: manage && status !== "done" && status !== "cancelled",
  }
}

export function hostedEventHasActions(actions: HostedEventActions): boolean {
  return (
    actions.hostTools ||
    actions.chat ||
    actions.announce ||
    actions.duplicate ||
    actions.edit
  )
}
