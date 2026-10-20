"use client"

import { useHostCounters, useEventTicketTypes } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { hrefForRoute } from "@/components/console/route"
import { SettingRows, type SettingRowItem } from "@/components/console/setting-rows"

import { useConsoleEvent } from "../console-context"
import { useConsoleFormat } from "../format"

/**
 * The event at a glance, in the app's Host tools order: the number that matters before the day (who is
 * signed up, against what limit), when and where, then the event's settings as one list. No counters strip,
 * label/value table or shortcut buttons repeating the rail.
 */
export function OverviewScreen() {
  const { t } = useT("host-event")
  const { eventId, event, can } = useConsoleEvent()
  const eventTimeZone = event.timezone ?? undefined
  const format = useConsoleFormat(eventTimeZone)
  const zoneShort = event.scheduledAt ? format.zoneLabel(event.scheduledAt) : null
  const counters = useHostCounters(eventId)
  const ticketTypes = useEventTicketTypes(eventId)
  const types = ticketTypes.data ?? []
  const data = counters.data

  const facts = data
    ? [
        t("facts.signed_up", { count: data.registered }),
        data.capacity == null ? t("facts.no_limit") : t("facts.of_capacity", { capacity: data.capacity }),
        data.waitlisted > 0 ? t("facts.waitlist", { count: data.waitlisted }) : null,
        data.checkedIn > 0 ? t("facts.checked_in", { count: data.checkedIn }) : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null

  const when = event.endsAt
    ? t("details.when_range", { start: format.dateTime(event.scheduledAt), end: format.time(event.endsAt) })
    : format.dateTime(event.scheduledAt)

  const items: SettingRowItem[] = [
    ...(can("view_roster")
      ? [{ key: "attendees", label: t("rows.attendees"), value: data ? format.number(data.registered) : undefined, href: hrefForRoute({ kind: "event", eventId, section: "attendees" }) }]
      : []),
    ...(can("manage_page")
      ? [{
          key: "page",
          label: t("page.title"),
          value: event.pageStatus ? t(`rows.page_${event.pageStatus}`) : t("rows.page_none"),
          href: hrefForRoute({ kind: "event", eventId, section: "page" }),
        }]
      : []),
    ...(can("manage_tickets")
      ? [{
          key: "tickets",
          label: t("tickets.title"),
          value: ticketTypes.isSuccess ? (types.length === 0 ? t("rows.none") : format.number(types.length)) : undefined,
          href: hrefForRoute({ kind: "event", eventId, section: "tickets" }),
        }]
      : []),
    ...(can("manage_team")
      ? [{ key: "team", label: t("rows.team"), value: format.number(Math.max(1, event.teamCount ?? 1)), href: hrefForRoute({ kind: "event", eventId, section: "team" }) }]
      : []),
    { key: "public", label: t("rows.public_view"), href: `/cleanups/${eventId}/`, external: true },
  ]

  return (
    <div className="flex max-w-[672px] flex-col gap-token-6">
      <section className="flex flex-col gap-token-1">
        {counters.isError ? (
          <p className="text-footnote text-console-ink-2">{t("facts.error")}</p>
        ) : (
          <p className="min-h-[25px] text-title3 font-semibold tabular-nums text-console-ink">{facts}</p>
        )}
        <p className="text-headline font-semibold text-console-ink">
          {when}
          {zoneShort ? ` ${zoneShort}` : ""}
        </p>
        <p className="text-footnote text-console-ink-2">
          {event.address ?? t("details.no_address")}
          {event.organization ? ` · ${event.organization.name}` : ""}
        </p>
      </section>

      <SettingRows items={items} />
    </div>
  )
}
