import { safeDateFormat, timeRangeLabel, zoneShortName } from "@civfix/contract/datetime"

const DAY_OPTIONS: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" }
const CLOCK_OPTIONS: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }

/**
 * The public page's one when line, "Tuesday, October 27 · 8:30 – 11:30 AM PDT": the long day (a visitor
 * from a shared link has no list around it to give the date context), the time range, and the event's
 * zone named, since the visitor may be elsewhere. An event without a usable zone reads in the visitor's.
 * "" for an unreadable start.
 */
export function formatEventWhen(
  startsAt: string,
  endsAt: string | null | undefined,
  timezone: string | null | undefined,
  locale: string,
): string {
  const day = safeDateFormat(startsAt, locale, DAY_OPTIONS, timezone)
  if (day === "") return ""
  const zone = timezone && zoneShortName(Date.parse(startsAt), timezone, locale)
  const time =
    (endsAt ? timeRangeLabel(startsAt, endsAt, locale, timezone || undefined) : "") ||
    safeDateFormat(startsAt, locale, CLOCK_OPTIONS, timezone)
  return [`${day} · ${time}`, zone || null].filter(Boolean).join(" ")
}
