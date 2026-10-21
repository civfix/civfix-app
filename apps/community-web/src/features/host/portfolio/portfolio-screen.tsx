"use client"

import { useState } from "react"
import { ChevronDown, Plus } from "lucide-react"
import type { OrganizationDTO } from "@civfix/contract"
import {
  actableOrganizations,
  hostedEventRows,
  useAuthState,
  useMyHostedEvents,
  useMyOrganizations,
} from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { useConsoleUrlState } from "@/components/console/url-state"
import { useGate } from "@/components/console/query-state"
import { ConsoleButton } from "@/components/console/button"
import { ConsoleMenu } from "@/components/console/menu"
import { ConsoleOrgLogo } from "@/components/console/org-logo"
import { ConsoleAvatar } from "@/components/console/person-row"
import { EmptyState, StateGate } from "@/components/console/states"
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
  const empty = upcomingRows.length === 0 && pastRows.length === 0 && !past.isPending
  // Nothing hosted yet: the empty state's own button is the way to create one, as the app's first-event card is.
  const teaching = upcoming.isSuccess && empty

  const navItems = useConsoleHomeNav(orgs.data, {
    portfolio: t("nav.events"),
    newOrg: to("nav.new_org", { defaultValue: "New organization" }),
  })

  const noOrgs = orgs.isSuccess && (orgs.data?.length ?? 0) === 0
  const railMode = useConsoleRailMode()

  const scopeOrgs = actableOrganizations(orgs.data) ?? []

  // The page is the list of events you host, as the app's Events you host page is: no KPI tiles or trend
  // chart above it (they counted the list below, or charted nothing); per-event numbers are a click away.
  // On a phone it is the app's pushed page, so its toolbar leads back out to the app.
  return (
    <ConsoleShell
      navItems={navItems}
      activeId="portfolio"
      title={t("title")}
      up={{ label: tc("shell.home"), href: "/" }}
    >
      {notFoundPath ? (
        <p role="status" className="mb-token-4 text-footnote text-console-ink-2">
          {t("unknown_route")}
        </p>
      ) : null}

      <section aria-label={t("list.title")} className="flex flex-col gap-token-3">
        {scopeOrgs.length > 0 || !teaching ? (
          <div className="flex max-w-[672px] items-center justify-between gap-token-3">
            {scopeOrgs.length > 0 ? (
              <div className="min-w-0 max-w-[60%]">
                <ScopeMenu
                  orgs={scopeOrgs}
                  allOrgs={orgs.data ?? []}
                  activeOrgId={orgFilter}
                  onSelect={(orgId) => set({ status: orgId, cursor: null })}
                />
              </div>
            ) : (
              <span />
            )}
            {teaching ? null : (
              <ConsoleButton variant="secondary" size="sm" onClick={openEventCreator}>
                <Plus aria-hidden />
                {t("list.create")}
              </ConsoleButton>
            )}
          </div>
        ) : null}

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
                <ShowMoreLink
                  busy={upcoming.isFetchingNextPage}
                  label={upcoming.isFetchingNextPage ? tc("action.loading") : t("list.show_more")}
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
                  <ShowMoreLink
                    busy={past.isFetchingNextPage}
                    label={past.isFetchingNextPage ? tc("action.loading") : t("list.show_more")}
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

        {teaching ? null : (
          <div className="max-w-[672px]">
            <SettingRows
              flush
              items={[{ key: "analytics", label: t("list.analytics_row"), href: "/host/analytics/", inApp: true }]}
            />
          </div>
        )}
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

const SCOPE_MARK = 20

/**
 * The app's scope button (`DashboardHeader`): whose events these are, as the mark, the name and a chevron on a
 * quiet pill, opening the list of hosts. No choice is every event you host, personal and for an organization,
 * because that is what the list without an organization returns.
 */
function ScopeMenu({
  orgs,
  allOrgs,
  activeOrgId,
  onSelect,
}: {
  orgs: readonly OrganizationDTO[]
  allOrgs: readonly OrganizationDTO[]
  activeOrgId: string | null
  onSelect: (orgId: string | null) => void
}) {
  const { t } = useT("host-portfolio")
  const { user } = useAuthState()
  // A suspended organization is no longer offered, but a link that names one still says whose list it is.
  const active = allOrgs.find((org) => org.id === activeOrgId) ?? null
  const name = active?.name ?? t("list.all_orgs")
  const mark = active ? (
    <ConsoleOrgLogo name={active.name} logoUrl={active.logoUrl ?? null} size={SCOPE_MARK} />
  ) : (
    <ConsoleAvatar
      person={{ id: user?.id ?? "", name: user?.displayName ?? name, avatarUrl: user?.avatarUrl ?? null }}
      size={SCOPE_MARK}
    />
  )
  return (
    <ConsoleMenu
      label={t("event-dashboard:scope.menu_a11y")}
      align="start"
      items={[
        { key: "all", label: t("list.all_orgs"), current: activeOrgId === null, onPress: () => onSelect(null) },
        ...orgs.map((org) => ({
          key: org.id,
          label: org.name,
          current: org.id === activeOrgId,
          onPress: () => onSelect(org.id),
        })),
      ]}
      trigger={({ open, toggle }) => (
        <ConsoleButton
          variant="secondary"
          size="sm"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={t("event-dashboard:scope.a11y", { name })}
          onClick={toggle}
          className="max-w-full pl-token-2"
        >
          {mark}
          <span className="min-w-0 truncate">{name}</span>
          <ChevronDown aria-hidden />
        </ConsoleButton>
      )}
    />
  )
}
