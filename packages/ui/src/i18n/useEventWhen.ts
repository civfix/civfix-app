import { useMemo } from "react"
import {
  eventWhenParts,
  type EventWhenInput,
  type EventWhenOptions,
  type EventWhenParts,
} from "@civfix/contract/datetime"
import { useLocale } from "./LocaleContext"
import { useRelativeTime } from "./useRelativeTime"
import { useViewerTimeZone } from "./useViewerTimeZone"

export interface EventWhen extends EventWhenParts {
  timeZone: string | undefined
  timeWithZone: string
  rangeWithZone: string | null
}

function withZone(label: string, zone: string | null): string {
  return zone === null ? label : `${label} ${zone}`
}

function buildEventWhen(
  scheduledAt: string,
  endsAt: string | null,
  timezone: string | null,
  opts: EventWhenOptions,
): EventWhen {
  const parts = eventWhenParts({ scheduledAt, endsAt, timezone }, opts)
  return {
    ...parts,
    timeZone: timezone ?? undefined,
    timeWithZone: withZone(parts.time, parts.zone),
    rangeWithZone: parts.range === null ? null : withZone(parts.range, parts.zone),
  }
}

export function useEventWhen(event: EventWhenInput): EventWhen {
  const { locale } = useLocale()
  const { weekdays } = useRelativeTime()
  const viewerTimeZone = useViewerTimeZone()
  const { scheduledAt, endsAt, timezone } = event
  return useMemo(
    () =>
      buildEventWhen(scheduledAt, endsAt ?? null, timezone ?? null, {
        locale,
        weekdays,
        viewerTimeZone,
      }),
    [scheduledAt, endsAt, timezone, locale, weekdays, viewerTimeZone],
  )
}

/** For a surface that may be about an event: null until there is one to date. */
export function useOptionalEventWhen(event: EventWhenInput | null): EventWhen | null {
  const { locale } = useLocale()
  const { weekdays } = useRelativeTime()
  const viewerTimeZone = useViewerTimeZone()
  const scheduledAt = event?.scheduledAt ?? null
  const endsAt = event?.endsAt ?? null
  const timezone = event?.timezone ?? null
  return useMemo(
    () =>
      scheduledAt === null
        ? null
        : buildEventWhen(scheduledAt, endsAt, timezone, { locale, weekdays, viewerTimeZone }),
    [scheduledAt, endsAt, timezone, locale, weekdays, viewerTimeZone],
  )
}
