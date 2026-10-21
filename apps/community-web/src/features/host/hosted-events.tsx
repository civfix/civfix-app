"use client"

import type { HostedEventDTO, HostedEventsWhen } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { hasHostCapability, hostedEventActions, hostedEventFacts } from "@civfix/ui/data"
import { useEventWhen, useLocale, useT } from "@civfix/ui/i18n"
import { Ellipsis, Megaphone, MessageCircle, Pencil } from "lucide-react"
import { ConsoleEventRow } from "@/components/console/event-row"
import { ConsoleButton } from "@/components/console/button"
import { ConsoleMenu, MENU_TRIGGER_ICON_CLASS, type ConsoleMenuItem } from "@/components/console/menu"
import { hrefForRoute } from "@/components/console/route"
import { webPathForEntry } from "@/components/home/nav-history"

import { useConsoleNavigation } from "./console-context"

// One decimal, as the app's hours formatter writes them, so both lists say "27.0 hours credited".
const HOURS_FORMAT = (locale: string) => new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })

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
  const { locale } = useLocale()
  const { go } = useConsoleNavigation()
  const when = useEventWhen({ scheduledAt: row.startsAt, endsAt: row.endsAt ?? null, timezone: row.timezone ?? null })
  const { day, month } = eventChip(row.startsAt, locale, when.timeZone)
  const time = [when.dow, when.timeWithZone].filter(Boolean).join(" ")
  // The same words as the app's row (`hostedEventFacts`): the host's part or the event's state, then the one
  // number the list is read for.
  const now = new Date()
  const ended = Date.parse(row.endsAt ?? row.startsAt) < now.getTime()
  const facts = hostedEventFacts(row, ended || row.status === "cancelled" ? "past" : "upcoming", now)
  const lead = facts.lead ? t(facts.lead.key, facts.lead.values) : null
  const fact = [
    facts.fact ? t(facts.fact.key, { ...facts.fact.values, hours: HOURS_FORMAT(locale).format(facts.hours ?? 0) }) : null,
    showWaitlist && row.waitlistCount > 0 ? t("list.waitlist", { count: row.waitlistCount }) : null,
  ]
    .filter(Boolean)
    .join(" · ")
  const live = facts.lead?.key === "event-dashboard:events.meta_now" && hasHostCapability(row, "check_in")
  const menu = hostedEventMenu(row, now, t)
  return (
    <ConsoleEventRow
      title={row.title}
      day={day}
      month={month}
      lead={lead}
      leadTone={facts.leadTone}
      time={time}
      fact={fact}
      place={showOrg ? (row.orgName ?? null) : null}
      onPress={() => go({ kind: "event", eventId: row.id, section: "overview" })}
      accessibilityLabel={t("list.open", { title: row.title })}
      trailing={
        live ? (
          <ConsoleButton
            variant="secondary"
            size="sm"
            aria-label={t("event-dashboard:events.check_in_a11y", { title: row.title })}
            onClick={() => go({ kind: "event", eventId: row.id, section: "checkin" })}
          >
            {t("event-dashboard:events.check_in")}
          </ConsoleButton>
        ) : menu.length > 0 ? (
          <ConsoleMenu
            label={t("event-dashboard:events.actions_a11y", { title: row.title })}
            items={menu}
            trigger={({ open, toggle }) => (
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={t("event-dashboard:events.actions_a11y", { title: row.title })}
                onClick={toggle}
                className={MENU_TRIGGER_ICON_CLASS}
              >
                <Ellipsis aria-hidden className="h-5 w-5" />
              </button>
            )}
          />
        ) : undefined
      }
    />
  )
}

/**
 * The app row's ⋯ menu (`hostedEventActions` decides for both), less what the console has no way to do: the
 * row itself is the console's host tools, and duplicating is the app's sheet with no address to link to.
 */
function hostedEventMenu(
  row: HostedEventDTO,
  now: Date,
  t: (key: string, values?: Record<string, unknown>) => string,
): ConsoleMenuItem[] {
  const actions = hostedEventActions(row, now)
  const items: ConsoleMenuItem[] = []
  if (actions.edit) {
    items.push({
      key: "edit",
      label: t("event-dashboard:events.edit"),
      icon: Pencil,
      href: webPathForEntry({ kind: "edit-cleanup", id: row.id }),
    })
  }
  if (actions.chat) {
    items.push({
      key: "chat",
      label: t("event-dashboard:events.open_chat"),
      icon: MessageCircle,
      href: webPathForEntry({ kind: "thread", id: row.id, roomKind: "cleanup" }),
    })
  }
  if (actions.announce) {
    items.push({
      key: "announce",
      label: t("event-dashboard:events.announce"),
      icon: Megaphone,
      href: hrefForRoute({ kind: "broadcast-new", eventId: row.id }),
    })
  }
  return items
}
