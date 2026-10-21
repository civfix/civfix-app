"use client"

import { CalendarDays } from "lucide-react"
import { useT } from "@civfix/ui/i18n"

import { useGate } from "@/components/console/query-state"
import { EmptyState, StateGate } from "@/components/console/states"

import { useConsoleOrg } from "../console-context"
import { HostedEventsListBody, openEventCreator, useHostedEventsList } from "../hosted-events"

export function OrgEventsSection() {
  const { t } = useT("host-org")
  const { t: tp } = useT("host-portfolio")
  const { orgId } = useConsoleOrg()
  // The same one list as Events you host: upcoming, then the recent past.
  const list = useHostedEventsList(orgId)
  const gate = useGate(list.upcoming)

  return (
    <section aria-labelledby="org-events" className="flex flex-col gap-token-3">
      <div className="flex flex-wrap items-center justify-between gap-token-3">
        <div>
          <h2 id="org-events" className="text-headline font-semibold text-console-ink">
            {t("events.title", { defaultValue: "Events" })}
          </h2>
          {/* The empty state already says how to link one, so the hint is said once. */}
          {!list.empty ? (
            <p className="text-caption text-console-ink-3">
              {t("events.subtitle", {
                defaultValue:
                  "Events linked to this organization. Link one from the event's Settings under Organization.",
              })}
            </p>
          ) : null}
        </div>
      </div>

      <StateGate
        {...gate}
        onRetry={list.refetch}
        empty={list.empty}
        emptyState={
          <EmptyState
            icon={CalendarDays}
            title={t("events.empty_title", { defaultValue: "No events linked yet" })}
            body={t("events.empty_body", {
              defaultValue:
                "Create an event, then open its Settings and pick this organization under Organization. Linked events show the organization's name and verification badge.",
            })}
            cta={{
              label: tp("list.create"),
              onPress: openEventCreator,
            }}
            tone="sky"
          />
        }
      >
        <HostedEventsListBody list={list} />
      </StateGate>
    </section>
  )
}
