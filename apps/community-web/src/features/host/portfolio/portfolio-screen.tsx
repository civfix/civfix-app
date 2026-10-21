"use client"

import { useState } from "react"
import { hostedEventRows, useMyHostedEvents, useMyOrganizations } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { useConsoleUrlState } from "@/components/console/url-state"
import { useGate } from "@/components/console/query-state"
import { ConsoleButton } from "@/components/console/button"
import { EmptyState, StateGate } from "@/components/console/states"
import { Select } from "@/components/console/forms/inputs"
import { useConsoleRailMode } from "@/components/console/use-media-query"
import { SettingRows } from "@/components/console/setting-rows"

import { ConsoleShell } from "../layout/console-shell"
import { useConsoleHomeNav } from "../layout/home-nav"
import { useConsoleNavigation } from "../console-context"
import { HostedEventRow, openEventCreator } from "../hosted-events"

export interface PortfolioScreenProps {
  notFoundPath: string | null
}

export function PortfolioScreen({ notFoundPath }: PortfolioScreenProps) {
  const { t } = useT("host-portfolio")
  const { t: tc } = useT("host-common")
  const { t: to } = useT("host-org")
  const { params, set } = useConsoleUrlState()
  const { go } = useConsoleNavigation()

  const orgFilter = params.status ?? null
  const [allPast, setAllPast] = useState(false)

  const orgs = useMyOrganizations()
  // The app's one list: what is coming up, then the most recent past events (the ones still waiting for
  // hours or a duplicate), the rest one click away. No Upcoming / Past / All switch.
  const upcoming = useMyHostedEvents("upcoming", orgFilter)
  const past = useMyHostedEvents("past", orgFilter)

  const eventsGate = useGate(upcoming)
  const upcomingRows = hostedEventRows(upcoming.data?.pages)
  const pastRows = hostedEventRows(past.data?.pages)
  const shownPast = allPast ? pastRows : pastRows.slice(0, PAST_PREVIEW)
  const empty = upcomingRows.length === 0 && pastRows.length === 0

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
          onRetry={() => {
            void upcoming.refetch()
            void past.refetch()
          }}
          empty={empty}
          emptyState={
            <EmptyState
              title={t("list.empty_title_all")}
              body={t("list.empty_body")}
              cta={{ label: t("list.create"), onPress: openEventCreator }}
            />
          }
        >
          {/* Flat ruled rows on the ground, as the app's list draws them; no card around the list. */}
          <div className="flex max-w-[672px] flex-col gap-token-5">
            <div>
              <h2 className="mb-token-1 text-footnote font-semibold text-console-ink">{t("list.when_upcoming")}</h2>
              {upcomingRows.length === 0 ? (
                <p className="text-footnote text-console-ink-2">{t("list.empty_title_upcoming")}</p>
              ) : (
                upcomingRows.map((row) => <HostedEventRow key={row.id} row={row} showOrg showWaitlist />)
              )}
              {upcoming.hasNextPage ? (
                <MoreButton
                  busy={upcoming.isFetchingNextPage}
                  label={upcoming.isFetchingNextPage ? tc("action.loading") : tc("action.load_more")}
                  onClick={() => void upcoming.fetchNextPage()}
                />
              ) : null}
            </div>
            {pastRows.length > 0 ? (
              <div>
                <h2 className="mb-token-1 text-footnote font-semibold text-console-ink">{t("list.when_past")}</h2>
                {shownPast.map((row) => (
                  <HostedEventRow key={row.id} row={row} showOrg />
                ))}
                {(!allPast && pastRows.length > PAST_PREVIEW) || (allPast && past.hasNextPage) ? (
                  <MoreButton
                    busy={past.isFetchingNextPage}
                    label={past.isFetchingNextPage ? tc("action.loading") : tc("action.load_more")}
                    onClick={() => {
                      if (!allPast) setAllPast(true)
                      else void past.fetchNextPage()
                    }}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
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

const PAST_PREVIEW = 3

function MoreButton({ busy, label, onClick }: { busy: boolean; label: string; onClick: () => void }) {
  return (
    <div className="flex justify-start pt-token-2">
      <ConsoleButton variant="ghost" size="sm" disabled={busy} onClick={onClick}>
        {label}
      </ConsoleButton>
    </div>
  )
}
