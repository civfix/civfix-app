"use client"

import { useState } from "react"
import type { HostedEventDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { hasHostCapability, hostedEventActions, hostedEventFacts, hostedEventRows, useMyHostedEvents } from "@civfix/ui/data"
import { useEventWhen, useLocale, useT } from "@civfix/ui/i18n"
import { Ellipsis, Megaphone, MessageCircle, Pencil } from "lucide-react"
import { ConsoleEventRow } from "@/components/console/event-row"
import { ConsoleButton } from "@/components/console/button"
import { ConsoleMenu, MENU_TRIGGER_ICON_CLASS, type ConsoleMenuItem } from "@/components/console/menu"
import { hrefForRoute } from "@/components/console/route"
import { webPathForEntry } from "@/components/home/nav-history"

import { useConsoleNavigation } from "./console-context"

// As the app's hours formatter writes them for reading: one decimal, a whole number without its ".0".
const HOURS_FORMAT = (locale: string) => new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 1 })

/** Event creation lives in the public app, outside the console's client-side router. */
const EVENT_CREATE_PATH = "/host/"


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

const PAST_PREVIEW = 3

/**
 * The app's one list of hosted events: what is coming up, then the most recent past events (the ones still
 * waiting for hours or a duplicate), the rest one click away. No Upcoming / Past / All switch, on the
 * portfolio and on an organization's events alike.
 */
export function useHostedEventsList(orgId: string | null) {
  const [allPast, setAllPast] = useState(false)
  const upcoming = useMyHostedEvents("upcoming", orgId)
  const past = useMyHostedEvents("past", orgId)
  const upcomingRows = hostedEventRows(upcoming.data?.pages)
  const pastRows = hostedEventRows(past.data?.pages)
  const empty = upcomingRows.length === 0 && pastRows.length === 0 && !past.isPending
  return {
    upcoming,
    past,
    upcomingRows,
    pastRows,
    shownPast: allPast ? pastRows : pastRows.slice(0, PAST_PREVIEW),
    morePast: (!allPast && pastRows.length > PAST_PREVIEW) || (allPast && past.hasNextPage),
    showMorePast: () => {
      if (!allPast) setAllPast(true)
      else void past.fetchNextPage()
    },
    empty,
    refetch: () => {
      void upcoming.refetch()
      void past.refetch()
    },
  }
}

export type HostedEventsList = ReturnType<typeof useHostedEventsList>

export function HostedEventsListBody({ list, showOrg = false }: { list: HostedEventsList; showOrg?: boolean }) {
  const { t } = useT("host-portfolio")
  const { t: tc } = useT("host-common")
  return (
    // Flat ruled rows on the ground, as the app's list draws them; no card around the list.
    <div className="flex max-w-[672px] flex-col gap-token-5">
      <div>
        <h2 className="mb-token-1 text-footnote font-semibold text-console-ink">{t("list.when_upcoming")}</h2>
        {list.upcomingRows.length === 0 ? (
          <p className="text-footnote text-console-ink-2">{t("list.empty_title_upcoming")}</p>
        ) : (
          list.upcomingRows.map((row) => <HostedEventRow key={row.id} row={row} showOrg={showOrg} showWaitlist />)
        )}
        {list.upcoming.hasNextPage ? (
          <ShowMoreLink
            busy={list.upcoming.isFetchingNextPage}
            label={list.upcoming.isFetchingNextPage ? tc("action.loading") : t("list.show_more")}
            onClick={() => void list.upcoming.fetchNextPage()}
          />
        ) : null}
      </div>
      {list.pastRows.length > 0 ? (
        <div>
          <h2 className="mb-token-1 text-footnote font-semibold text-console-ink">{t("list.when_past")}</h2>
          {list.shownPast.map((row) => (
            <HostedEventRow key={row.id} row={row} showOrg={showOrg} />
          ))}
          {list.morePast ? (
            <ShowMoreLink
              busy={list.past.isFetchingNextPage}
              label={list.past.isFetchingNextPage ? tc("action.loading") : t("list.show_more")}
              onClick={list.showMorePast}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/** The app's "Show more": an underlined tertiary link in secondary ink at the list's leading edge. */
function ShowMoreLink({ busy, label, onClick }: { busy: boolean; label: string; onClick: () => void }) {
  return (
    <div className="flex min-h-11 items-center">
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        className="min-h-11 rounded-xs py-token-2 text-footnote font-semibold text-console-ink-2 underline transition-colors duration-d1 hover:text-console-ink focus-visible:outline-none focus-visible:shadow-console-ring disabled:cursor-not-allowed disabled:text-console-ink-3"
      >
        {label}
      </button>
    </div>
  )
}
