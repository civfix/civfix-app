import type { CleanupDTO, EventInsights, EventPhase } from "@civfix/contract"
import type { HostStage } from "@civfix/contract/host"
import type { UseRelativeTime } from "../../i18n"
import { relativeLineFor, type HostRowKey } from "./hostSurfaceModel"
import { relativeUntil } from "./hostTime"

type Translate = (key: string, options?: Record<string, unknown>) => string

export interface HostRowCounts {
  stillToCheckIn: number
  unmarked: number
  checkedInSeats: number
  linkedReportCount: number
}

export function hostRowSub(
  row: HostRowKey,
  event: CleanupDTO,
  counts: HostRowCounts,
  t: Translate,
): string | undefined {
  switch (row) {
    case "share":
      return event.pageSlug ?? event.referenceCode ?? undefined
    case "chat":
      return t("row.chat_sub")
    case "announce":
      return t("row.announce_sub")
    case "check_in":
    case "scan":
      return counts.stillToCheckIn > 0
        ? t("row.check_in_sub", { count: counts.stillToCheckIn })
        : undefined
    case "mark_no_shows":
      return t("row.mark_no_shows_sub", { count: counts.unmarked })
    case "log_hours":
      return counts.checkedInSeats > 0
        ? t("row.log_hours_sub", { count: counts.checkedInSeats })
        : t("row.log_hours_none")
    case "resources":
      return event.jurisdictionGeoid == null ? t("row.resources_no_city") : undefined
    case "linked_reports":
      return counts.linkedReportCount > 0
        ? t("row.linked_reports_sub")
        : t("row.linked_reports_none")
    default:
      return undefined
  }
}

export function hostRowValue(
  row: HostRowKey,
  event: CleanupDTO,
  counts: HostRowCounts,
): string | undefined {
  if (row === "team" && event.teamCount != null) return String(event.teamCount)
  if (row === "linked_reports" && counts.linkedReportCount > 0) {
    return String(counts.linkedReportCount)
  }
  return undefined
}

export interface HostRelativeInput {
  stage: HostStage
  now: number
  startsAt: number
  endsAt: number | null
  scheduledAt: string
}

export function hostRelativeLine(
  input: HostRelativeInput,
  t: Translate,
  relative: UseRelativeTime["relative"],
): string | null {
  const { stage, now } = input
  if (stage === "cancelled") return t("phase.called_off")
  if (stage === "past" || stage === "wrapping_up") {
    return relativeLineFor(relative(input.endsAt ?? input.scheduledAt, now), (when) =>
      t("phase.ended_on", { when }),
    )
  }
  if (stage === "underway") {
    return relativeLineFor(relative(input.scheduledAt, now), (when) => t("phase.started", { when }))
  }
  return relativeLineFor(relativeUntil(relative, input.startsAt, now), (when) =>
    t("phase.starts", { when }),
  )
}

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/** A span in words ("5 days", "3 hours"): the status line is read, not scanned, so no "5d". */
export function spanWords(ms: number, t: Translate): string {
  const abs = Math.abs(ms)
  if (abs >= DAY_MS) return t("span.days", { count: Math.round(abs / DAY_MS) })
  if (abs >= HOUR_MS) return t("span.hours", { count: Math.round(abs / HOUR_MS) })
  return t("span.minutes", { count: Math.max(1, Math.round(abs / MINUTE_MS)) })
}

export interface HostStatusWhenInput {
  stage: HostStage
  now: number
  startsAt: number
  endsAt: number | null
}

/** The second half of the status line: how far the event is from now, in words. */
export function hostStatusWhen(input: HostStatusWhenInput, t: Translate): string | null {
  const { stage, now, startsAt, endsAt } = input
  if (stage === "cancelled") return null
  if (stage === "past" || stage === "wrapping_up") {
    const end = endsAt ?? startsAt
    return Number.isFinite(end) ? t("status.ended_ago", { span: spanWords(now - end, t) }) : null
  }
  if (!Number.isFinite(startsAt)) return null
  if (stage === "underway") return t("status.started_ago", { span: spanWords(now - startsAt, t) })
  return t("status.starts_in", { span: spanWords(startsAt - now, t) })
}

export interface HostFactsInput {
  phase: EventPhase
  event: CleanupDTO
  insights: EventInsights | undefined
}

/**
 * The event's one numbers line, the facts a host acts on at this point: before it, how many are going
 * against the limit; while it runs, who has arrived; after it, who came and the hours credited.
 */
export function hostFactsLine({ phase, event, insights }: HostFactsInput, t: Translate): string | null {
  if (phase === "cancelled") return null
  const seats = insights?.seats
  const registered = seats?.registered ?? event.registeredCount ?? 0
  const parts: string[] = []
  if (phase === "live") {
    parts.push(t("facts.checked_in", { checked: seats?.checkedIn ?? event.checkedInCount ?? 0, registered }))
    if (seats && seats.waitlisted > 0) parts.push(t("facts.waitlist", { count: seats.waitlisted }))
    return parts.join(" · ")
  }
  if (phase === "ended") {
    parts.push(t("facts.came", { came: seats?.checkedIn ?? event.checkedInCount ?? 0, registered }))
    if (insights) parts.push(t("facts.hours", { count: insights.hours.credited }))
    return parts.join(" · ")
  }
  const capacity = seats?.capacity ?? null
  parts.push(
    capacity === null
      ? t("facts.going_no_limit", { count: registered })
      : t("facts.going_of", { count: registered, capacity }),
  )
  if (seats && seats.waitlisted > 0) parts.push(t("facts.waitlist", { count: seats.waitlisted }))
  return parts.join(" · ")
}
