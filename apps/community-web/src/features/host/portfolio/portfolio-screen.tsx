"use client"

import type { HostedEventsWhen } from "@civfix/contract"
import { hostedEventRows, useMyHostedEvents, useMyOrganizations } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { useConsoleUrlState } from "@/components/console/url-state"
import { useGate } from "@/components/console/query-state"
import { ConsoleButton } from "@/components/console/button"
import { EmptyState, StateGate } from "@/components/console/states"
import { SegmentedControl } from "@/components/console/forms/segmented-control"
import { Select } from "@/components/console/forms/inputs"
import { useConsoleRailMode } from "@/components/console/use-media-query"
import { SettingRows } from "@/components/console/setting-rows"

import { ConsoleShell } from "../layout/console-shell"
import { useConsoleHomeNav } from "../layout/home-nav"
import { useConsoleNavigation } from "../console-context"
import { HOSTED_WHENS, HostedEventRow, isHostedWhen, openEventCreator } from "../hosted-events"

export interface PortfolioScreenProps {
  notFoundPath: string | null
}

export function PortfolioScreen({ notFoundPath }: PortfolioScreenProps) {
  const { t } = useT("host-portfolio")
  const { t: tc } = useT("host-common")
  const { t: to } = useT("host-org")
  const { params, set } = useConsoleUrlState()
  const { go } = useConsoleNavigation()

  const when: HostedEventsWhen = isHostedWhen(params.who) ? params.who : "upcoming"
  const orgFilter = params.status ?? null

  const orgs = useMyOrganizations()
  const events = useMyHostedEvents(when, orgFilter)

  const eventsGate = useGate(events)
  const rows = hostedEventRows(events.data?.pages)

  const navItems = useConsoleHomeNav(orgs.data, {
    portfolio: t("nav.events"),
    newOrg: to("nav.new_org", { defaultValue: "New organization" }),
  })

  const noOrgs = orgs.isSuccess && (orgs.data?.length ?? 0) === 0
  const railMode = useConsoleRailMode()

  // The page is the list of events you host, as the app's Events you host page is: no KPI tiles or trend
  // chart above it (they counted the list below, or charted nothing); per-event numbers are a click away.
  return (
    <ConsoleShell
      navItems={navItems}
      activeId="portfolio"
      title={t("title")}
      headerActions={
        <ConsoleButton variant="outline" size="sm" onClick={openEventCreator}>
          {t("list.create")}
        </ConsoleButton>
      }
    >
      {notFoundPath ? (
        <p role="status" className="mb-token-4 text-footnote text-console-ink-2">
          {t("unknown_route")}
        </p>
      ) : null}

      <section aria-label={t("list.title")} className="flex flex-col gap-token-3">
        <div className="flex flex-wrap items-center gap-token-2">
          <SegmentedControl
            size="sm"
            label={t("list.when")}
            value={when}
            onChange={(value) => set({ who: value, cursor: null })}
            options={HOSTED_WHENS.map((value) => ({ value, label: t(`list.when_${value}`) }))}
          />
          {/* Who hosted is a different question from when, so it is a separate control at the far edge rather
              than a second segmented row that reads as part of the first. */}
          {(orgs.data?.length ?? 0) > 0 ? (
            <Select
              aria-label={t("list.org_filter")}
              className="h-8 w-auto min-w-[10rem]"
              wrapperClassName="ml-auto w-auto"
              value={orgFilter ?? "all"}
              onChange={(event) => {
                const value = event.target.value
                set({ status: value === "all" ? null : value, cursor: null })
              }}
              options={[
                { value: "all", label: t("list.all_orgs") },
                ...(orgs.data ?? []).map((org) => ({ value: org.id, label: org.name })),
              ]}
            />
          ) : null}
        </div>

        <StateGate
          {...eventsGate}
          onRetry={() => void events.refetch()}
          empty={rows.length === 0}
          emptyState={
            <EmptyState
              title={t(`list.empty_title_${when}`)}
              body={t("list.empty_body")}
              cta={{ label: t("list.create"), onPress: openEventCreator }}
            />
          }
        >
          {/* Flat ruled rows on the ground, as the app's list draws them; no card around the list. */}
          <div className="max-w-[672px]">
            {rows.map((row) => (
              <HostedEventRow key={row.id} row={row} showOrg showWaitlist />
            ))}
          </div>
          {events.hasNextPage ? (
            <div className="flex justify-center">
              <ConsoleButton
                variant="outline"
                size="sm"
                disabled={events.isFetchingNextPage}
                onClick={() => void events.fetchNextPage()}
              >
                {events.isFetchingNextPage ? tc("action.loading") : tc("action.load_more")}
              </ConsoleButton>
            </div>
          ) : null}
        </StateGate>

        <div className="max-w-[672px]">
          <SettingRows items={[{ key: "analytics", label: t("list.analytics_row"), href: "/host/analytics/", external: true }]} />
        </div>
      </section>

      {noOrgs ? (
        <section className="mt-token-8">
          <h2 className="mb-token-2 text-footnote font-semibold text-console-ink">{to("portfolio.empty_title")}</h2>
          <div className="flex flex-wrap items-center justify-between gap-token-3 rounded-md bg-console-surface px-token-4 py-token-3">
            <p className="min-w-0 flex-1 text-footnote text-console-ink-2">{to("portfolio.empty_body")}</p>
            <ConsoleButton variant="outline" size="sm" onClick={() => go({ kind: "org-new" })}>
              {to("portfolio.empty_cta")}
            </ConsoleButton>
          </div>
        </section>
      ) : null}

      {/* A phone has no rail: the organizations it lists are a list here instead of a tab bar of their own. */}
      {railMode === "bottom-tabs" && !noOrgs ? (
        <div className="mt-token-8">
          <SettingRows
            label={to("nav.organizations", { defaultValue: "Organizations" })}
            items={navItems
              .filter((item) => item.id !== "portfolio")
              .map((item) => ({ key: item.id, label: item.label, href: item.href }))}
          />
        </div>
      ) : null}
    </ConsoleShell>
  )
}
