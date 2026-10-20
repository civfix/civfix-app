"use client"

import type { HostedEventDTO, HostedEventsWhen } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { ConsoleEventRow } from "@/components/console/event-row"
import { useEventWhen, useLocale, useT } from "@civfix/ui/i18n"

import { useConsoleNavigation } from "./console-context"

export const HOSTED_WHENS: readonly HostedEventsWhen[] = ["upcoming", "past", "all"]

/** Event creation lives in the public app, outside the console's client-side router. */
const EVENT_CREATE_PATH = "/host/"

export function isHostedWhen(value: string | undefined): value is HostedEventsWhen {
  return value !== undefined && (HOSTED_WHENS as readonly string[]).includes(value)
}

export function openEventCreator(): void {
  window.location.assign(EVENT_CREATE_PATH)
}

export interface HostedEventRowProps {
  row: HostedEventDTO
  showOrg?: boolean
  showWaitlist?: boolean
}

/**
 * An event you host, in the console's lists: the app's event row (date mark, title, info line) drawn in
 * the console's DOM, so the console and the app draw an event one way. The info line leads with its status when it is not
 * simply upcoming, then the time, then sign-ups; the second line names the organization it is hosted as.
 */
export function HostedEventRow({ row, showOrg = false, showWaitlist = false }: HostedEventRowProps) {
  const { t } = useT("host-portfolio")
  const { t: tEnums } = useT("enums")
  const { locale } = useLocale()
  const { go } = useConsoleNavigation()
  const when = useEventWhen({ scheduledAt: row.startsAt, endsAt: row.endsAt ?? null, timezone: row.timezone ?? null })
  const { day, month } = eventChip(row.startsAt, locale, when.timeZone)
  const time = [when.dow, when.timeWithZone].filter(Boolean).join(" ")
  const lead = row.status === "upcoming" ? null : tEnums(`eventStatus.${row.status}`)
  const fact = [
    t("list.signed_up", { count: row.registeredCount }),
    showWaitlist && row.waitlistCount > 0 ? t("list.waitlist", { count: row.waitlistCount }) : null,
  ]
    .filter(Boolean)
    .join(" · ")
  return (
    <ConsoleEventRow
      title={row.title}
      day={day}
      month={month}
      lead={lead}
      leadTone={row.status === "cancelled" ? "danger" : "default"}
      time={time}
      fact={fact}
      place={showOrg ? (row.orgName ?? null) : null}
      onPress={() => go({ kind: "event", eventId: row.id, section: "overview" })}
      accessibilityLabel={t("list.open", { title: row.title })}
    />
  )
}
