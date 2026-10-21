"use client"

import type { CleanupDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { CalendarDays } from "lucide-react"
import { organizationEventRows, useOrganizationEvents } from "@civfix/ui/data"
import { useEventWhen, useLocale, useT } from "@civfix/ui/i18n"

import { useGate } from "@/components/console/query-state"
import { ConsoleEventRow } from "@/components/console/event-row"
import { EmptyState, StateGate } from "@/components/console/states"
import { webPathForEntry } from "@/components/home/nav-history"

import { useConsoleOrg } from "../console-context"
import { HostedEventsListBody, openEventCreator, useHostedEventsList } from "../hosted-events"

/**
 * An organization's events. Owners and admins host every event linked to it, so they get the hosted list with
 * its host facts and actions; a plain member hosts none of them (the portfolio counts only events you run), so a
 * member reads the organization's own event list, as its public page shows it, each opening the event page.
 */
export function OrgEventsSection() {
  const { canManage } = useConsoleOrg()
  return canManage ? <ManagedOrgEvents /> : <MemberOrgEvents />
}

function SectionHead({ hint }: { hint: boolean }) {
  const { t } = useT("host-org")
  return (
    <div>
      <h2 id="org-events" className="text-headline font-semibold text-console-ink">
        {t("events.title")}
      </h2>
      {hint ? <p className="text-caption text-console-ink-3">{t("events.subtitle")}</p> : null}
    </div>
  )
}

function ManagedOrgEvents() {
  const { t } = useT("host-org")
  const { t: tp } = useT("host-portfolio")
  const { orgId } = useConsoleOrg()
  // The same one list as Events you host: upcoming, then the recent past.
  const list = useHostedEventsList(orgId)
  const gate = useGate(list.upcoming)

  return (
    <section aria-labelledby="org-events" className="flex flex-col gap-token-3">
      {/* The empty state already says how to link one, so the hint is said once. */}
      <SectionHead hint={!list.empty} />
      <StateGate
        {...gate}
        onRetry={list.refetch}
        empty={list.empty}
        emptyState={
          <EmptyState
            icon={CalendarDays}
            title={t("events.empty_title")}
            body={t("events.empty_body")}
            cta={{ label: tp("list.create"), onPress: openEventCreator }}
            tone="sky"
          />
        }
      >
        <HostedEventsListBody list={list} />
      </StateGate>
    </section>
  )
}

function MemberOrgEvents() {
  const { t } = useT("host-org")
  const { org } = useConsoleOrg()
  const upcoming = useOrganizationEvents(org.slug, "upcoming")
  const past = useOrganizationEvents(org.slug, "past")
  const gate = useGate(upcoming)
  const upcomingRows = organizationEventRows(upcoming.data?.pages)
  const pastRows = organizationEventRows(past.data?.pages)
  const empty = upcomingRows.length === 0 && pastRows.length === 0 && !past.isPending

  return (
    <section aria-labelledby="org-events" className="flex flex-col gap-token-3">
      <SectionHead hint={false} />
      <StateGate
        {...gate}
        onRetry={() => {
          void upcoming.refetch()
          void past.refetch()
        }}
        empty={empty}
        emptyState={<EmptyState icon={CalendarDays} title={t("events.empty_upcoming")} />}
      >
        <div className="flex max-w-[672px] flex-col gap-token-5">
          <div>
            <h3 className="mb-token-1 text-footnote font-semibold text-console-ink">{t("events.upcoming")}</h3>
            {upcomingRows.length === 0 ? (
              <p className="text-footnote text-console-ink-2">{t("events.empty_upcoming")}</p>
            ) : (
              upcomingRows.map((event) => <OrgEventRow key={event.id} event={event} />)
            )}
          </div>
          {pastRows.length > 0 ? (
            <div>
              <h3 className="mb-token-1 text-footnote font-semibold text-console-ink">{t("events.past")}</h3>
              {pastRows.map((event) => (
                <OrgEventRow key={event.id} event={event} />
              ))}
            </div>
          ) : null}
        </div>
      </StateGate>
    </section>
  )
}

function OrgEventRow({ event }: { event: CleanupDTO }) {
  const { t } = useT("event-card")
  const { t: tp } = useT("host-portfolio")
  const { locale } = useLocale()
  const when = useEventWhen({ scheduledAt: event.scheduledAt, endsAt: event.endsAt ?? null, timezone: event.timezone ?? null })
  const { day, month } = eventChip(event.scheduledAt, locale, when.timeZone)
  return (
    <ConsoleEventRow
      title={event.title}
      day={day}
      month={month}
      time={[when.dow, when.timeWithZone].filter(Boolean).join(" ")}
      fact={t("going", { count: event.going })}
      place={event.address ?? null}
      onPress={() => window.location.assign(webPathForEntry({ kind: "cleanup", id: event.id }))}
      accessibilityLabel={tp("list.open", { title: event.title })}
    />
  )
}
