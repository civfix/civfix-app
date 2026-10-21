import React, { useMemo, useState } from "react"
import { View } from "react-native"
import type { HostedEventDTO } from "@civfix/contract"
import { nextEventBoundaryMs } from "@civfix/contract/host"
import { makeThemedStyles } from "../../theme"
import { iconMap } from "../../typography"
import { EmptyState, ListRow, SignInPrompt } from "../../primitives"
import { NOW_TICK_MS, useAuthState, useNow, useRequireAuth } from "../../data"
import { actableOrganizations, useMyOrganizations } from "../../data/hooks/orgs"
import { hostedEventRows, useMyHostedEvents } from "../../data/hooks/host"
import { useT } from "../../i18n"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { CollaboratorsSection } from "./dashboard/CollaboratorsSection"
import { DashboardHeader, ScopeMenu } from "./dashboard/DashboardHeader"
import { useScopeMenu } from "./dashboard/useScopeMenu"
import { DuplicateEventSheet } from "./dashboard/DuplicateEventSheet"
import { FirstEventCard } from "./dashboard/FirstEventCard"
import { HostedEventsSection } from "./dashboard/HostedEventsSection"
import { dashboardScope, firstEventState, hostedEventWindow, portfolioKpis } from "./dashboard/dashboardModel"
import { useDashboardStore } from "./dashboard/dashboardStore"
import { useHostedEventNav } from "./dashboard/useHostedEventNav"

function soonestBoundary(events: readonly HostedEventDTO[], at: number): number | null {
  const ahead = events.flatMap((event) => {
    const boundary = nextEventBoundaryMs(hostedEventWindow(event), at)
    return boundary === null ? [] : [boundary]
  })
  return ahead.length === 0 ? null : Math.min(...ahead)
}

export function EventDashboardBody() {
  const styles = useStyles()
  const { ScrollView } = useScrollHost()
  const { t } = useT("event-dashboard")
  const { isAuthenticated, isPending: authPending } = useAuthState()
  const requireAuth = useRequireAuth()

  const requestedOrgId = useDashboardStore((s) => s.orgId)
  const setOrgId = useDashboardStore((s) => s.setOrgId)

  const [duplicating, setDuplicating] = useState<HostedEventDTO | null>(null)
  const scopeMenu = useScopeMenu()

  const orgsQuery = useMyOrganizations()
  const orgs = useMemo(() => actableOrganizations(orgsQuery.data) ?? [], [orgsQuery.data])
  const scope = useMemo(() => dashboardScope(orgs, requestedOrgId), [orgs, requestedOrgId])
  const activeOrgId = scope.orgId

  const upcoming = useMyHostedEvents("upcoming", activeOrgId)
  const past = useMyHostedEvents("past", activeOrgId)

  const upcomingEvents = useMemo(() => hostedEventRows(upcoming.data?.pages), [upcoming.data])
  const boundaryAt = soonestBoundary(upcomingEvents, Date.now())
  const nowMs = useNow(NOW_TICK_MS, { boundaryAt })
  const now = useMemo(() => new Date(nowMs), [nowMs])
  const kpis = portfolioKpis(upcoming.data?.pages)
  const teaching = firstEventState(kpis, upcomingEvents)

  const nav = useHostedEventNav(activeOrgId)
  const { onCreate } = nav

  if (!isAuthenticated && !authPending) {
    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.stateContent}
        showsVerticalScrollIndicator={false}
      >
        <SignInPrompt
          icon={iconMap.Calendar}
          variant="detail"
          title={t("state.signin_title")}
          body={t("state.signin_body")}
          onSignIn={() => requireAuth(() => {}, { next: "/dashboard" })}
        />
      </ScrollView>
    )
  }

  const listFailed = upcoming.isError && past.isError

  // The page is the list of events you host: no next-up card, chart carousel, totals or ranking above it.
  // The numbers live one row away, on the analytics screen.
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, listFailed || teaching ? styles.contentFill : null]}
      showsVerticalScrollIndicator={false}
    >
      {/* A whole-page state (nothing hosted yet, the list failed) sits centred in the page, not under the header. */}
      <View style={[styles.stack, listFailed || teaching ? styles.stackFill : null]}>
        <DashboardHeader scope={scope} teaching={teaching} scopeMenu={scopeMenu} onCreate={onCreate} />

        {listFailed ? (
          <EmptyState
            kind="error"
            variant="detail"
            icon={iconMap.CloudOff}
            title={t("events.error_title")}
            body={t("events.error_body")}
            onRetry={() => {
              void upcoming.refetch()
              void past.refetch()
            }}
          />
        ) : teaching ? (
          <FirstEventCard onCreate={onCreate} orgName={scope.org?.name ?? null} />
        ) : (
          <>
            <HostedEventsSection
              upcoming={upcoming}
              past={past}
              now={now}
              nav={nav}
              onDuplicate={setDuplicating}
            />

            <ListRow
              variant="setting"
              inset="none"
              title={t("numbers.row")}
              onPress={() => useNavStore.getState().push({ kind: "host-analytics" })}
              chevron
            />
          </>
        )}

        {scope.org ? <CollaboratorsSection org={scope.org} /> : null}
      </View>

      <ScopeMenu scopeMenu={scopeMenu} orgs={orgs} activeOrgId={activeOrgId} onSelect={setOrgId} />

      <DuplicateEventSheet event={duplicating} onClose={() => setDuplicating(null)} />
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
  },
  stack: {
    gap: t.space["6"],
  },
  contentFill: {
    flexGrow: 1,
  },
  stackFill: {
    flex: 1,
  },
  stateContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
}))
