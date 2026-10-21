import type { RegistrationRosterFilter } from "@civfix/contract"
import { ErrorCode, appErrorCode } from "@civfix/contract"

export const ROSTER_FILTERS: readonly RegistrationRosterFilter[] = [
  "all",
  "not_checked_in",
  "checked_in",
  "waitlisted",
]

/**
 * Check-in filters mean something only once the door has opened; before that (and on a cancelled event) the
 * only split left is the waitlist. A single remaining filter is no choice, so none are shown.
 */
export function visibleRosterFilters(
  hasTicketTypes: boolean,
  checkInsMatter = true,
): readonly RegistrationRosterFilter[] {
  const shown = ROSTER_FILTERS.filter(
    (f) => (hasTicketTypes || f !== "waitlisted") && (checkInsMatter || (f !== "checked_in" && f !== "not_checked_in")),
  )
  return shown.length > 1 ? shown : []
}

export function rosterMutationErrorKey(err: unknown): "roster.error_forbidden" | "roster.error" {
  return appErrorCode(err) === ErrorCode.FORBIDDEN ? "roster.error_forbidden" : "roster.error"
}
