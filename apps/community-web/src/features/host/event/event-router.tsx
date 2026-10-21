"use client"

import { Suspense, lazy, useMemo } from "react"
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  Megaphone,
  ScanLine,
  Settings,
  Ticket,
  Users,
  UserCog,
} from "lucide-react"
import type { HostCapability } from "@civfix/contract"
import { cleanupHostStanding, useAuthState, useCleanup, hasHostCapability } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { hrefForRoute, railSectionForRoute } from "@/components/console/route"
import type { ConsoleRoute, EventSection } from "@/components/console/route"
import { useGate } from "@/components/console/query-state"
import { LoadingState, NoAccessState, StateGate } from "@/components/console/states"

import { ConsoleShell } from "../layout/console-shell"
import { EventSwitcher } from "../layout/event-switcher"
import type { ConsoleNavItem } from "../layout/nav-items"
import { ConsoleEventProvider, useConsoleNavigation } from "../console-context"
import { ConsolePageState } from "../console-page-state"
import { EventStatusLine } from "./event-status-line"
import { useConsoleFormat } from "../format"
import { useConsoleRailMode } from "@/components/console/use-media-query"

const OverviewScreen = lazy(() =>
  import("./overview-screen").then((m) => ({ default: m.OverviewScreen })),
)
const PageBuilderScreen = lazy(() =>
  import("../page-builder/page-builder-screen").then((m) => ({ default: m.PageBuilderScreen })),
)
const TicketsScreen = lazy(() =>
  import("../tickets/tickets-screen").then((m) => ({ default: m.TicketsScreen })),
)
const AttendeesScreen = lazy(() =>
  import("../attendees/attendees-screen").then((m) => ({ default: m.AttendeesScreen })),
)
const CheckinScreen = lazy(() =>
  import("../checkin/checkin-screen").then((m) => ({ default: m.CheckinScreen })),
)
const BroadcastsRouter = lazy(() =>
  import("../broadcasts/broadcasts-router").then((m) => ({ default: m.BroadcastsRouter })),
)
const AnalyticsScreen = lazy(() =>
  import("../analytics/analytics-screen").then((m) => ({ default: m.AnalyticsScreen })),
)
const TeamScreen = lazy(() => import("../team/team-screen").then((m) => ({ default: m.TeamScreen })))
const SettingsScreen = lazy(() =>
  import("../settings/settings-screen").then((m) => ({ default: m.SettingsScreen })),
)

const SECTION_CAPABILITY: Record<EventSection, HostCapability> = {
  overview: "view_event_private",
  page: "manage_page",
  tickets: "manage_tickets",
  attendees: "view_roster",
  checkin: "check_in",
  broadcasts: "broadcast",
  analytics: "view_analytics",
  team: "manage_team",
  settings: "manage_event",
}

const SECTION_ICON = {
  overview: LayoutDashboard,
  page: FileText,
  tickets: Ticket,
  attendees: Users,
  checkin: ScanLine,
  broadcasts: Megaphone,
  analytics: BarChart3,
  team: UserCog,
  settings: Settings,
} as const

/** Overview is the fallback only for someone who may see it; otherwise exit would loop back here. */
export function noAccessExitRoute(canViewOverview: boolean, eventId: string): ConsoleRoute {
  return canViewOverview ? { kind: "event", eventId, section: "overview" } : { kind: "portfolio" }
}

export function EventRouter({ route }: { route: ConsoleRoute }) {
  const { t } = useT("host-event")
  const { go } = useConsoleNavigation()

  const eventId =
    route.kind === "event" ||
    route.kind === "broadcasts" ||
    route.kind === "broadcast-new" ||
    route.kind === "broadcast"
      ? route.eventId
      : ""

  const cleanup = useCleanup(eventId)
  const gate = useGate(cleanup)
  const event = cleanup.data ?? null
  const format = useConsoleFormat(event?.timezone ?? undefined)
  const viewerId = useAuthState().user?.id ?? null
  const standing = useMemo(() => cleanupHostStanding(event, viewerId), [event, viewerId])
  const section = railSectionForRoute(route)
  const phoneSection = useConsoleRailMode() === "bottom-tabs" && section !== "overview"

  const navItems = useMemo<ConsoleNavItem[]>(() => {
    if (!event) return []
    return (Object.keys(SECTION_CAPABILITY) as EventSection[])
      .filter((id) => hasHostCapability(standing, SECTION_CAPABILITY[id]))
      .map((id) => ({
        id,
        label: t(`nav.${id}`),
        icon: SECTION_ICON[id],
        href:
          id === "broadcasts"
            ? hrefForRoute({ kind: "broadcasts", eventId })
            : hrefForRoute({ kind: "event", eventId, section: id }),
      }))
  }, [event, eventId, standing, t])


  const allowed =
    section !== null && event !== null && hasHostCapability(standing, SECTION_CAPABILITY[section])

  // A link to an event the console cannot show at all (gone, or you are not on its team) gets the app's
  // page outside the shell, never the shell with an empty rail and a "Loading…" title over a card.
  if (gate.notFound) {
    return (
      <ConsolePageState
        title={t("not_found_title")}
        body={t("not_found_body")}
        actions={[{ label: t("back_to_your_events"), onPress: () => go({ kind: "portfolio" }) }]}
      />
    )
  }
  if (event !== null && navItems.length === 0) {
    return (
      <ConsolePageState
        title={t("not_on_team_title")}
        body={t("not_on_team_body")}
        actions={[{ label: t("view_event"), onPress: () => window.location.assign(`/cleanups/${eventId}/`) }]}
      />
    )
  }

  return (
    <ConsoleShell
      navItems={navItems}
      activeId={section}
      back={{ label: t("breadcrumb.events"), href: hrefForRoute({ kind: "portfolio" }) }}
      up={
        route.kind === "broadcast" || route.kind === "broadcast-new"
          ? { label: t("nav.broadcasts"), href: hrefForRoute({ kind: "broadcasts", eventId }) }
          : section === "overview"
            ? undefined
            : { label: t("nav.overview"), href: hrefForRoute({ kind: "event", eventId, section: "overview" }) }
      }
      // On a phone a section names itself, with the event as its context; the overview names the event.
      title={phoneSection && section ? t(`nav.${section}`) : (event?.title ?? "")}
      headerActions={phoneSection ? undefined : <EventSwitcher eventId={eventId} section={section} />}
      subtitle={
        phoneSection
          ? (event?.title ?? undefined)
          : event
            ? <EventStatusLine event={event} whenLabel={format.whenLabel(event.scheduledAt)} />
            : undefined
      }
    >
      <StateGate {...gate} onRetry={() => void cleanup.refetch()} skeleton={<LoadingState count={6} />}>
        {event === null ? null : !allowed ? (
          <NoAccessState
            title={t("no_access_title")}
            body={t("no_access_body")}
            onExit={() =>
              go(
                noAccessExitRoute(
                  hasHostCapability(standing, SECTION_CAPABILITY.overview),
                  eventId,
                ),
              )
            }
          />
        ) : (
          <ConsoleEventProvider eventId={eventId} event={event}>
            <Suspense fallback={<LoadingState count={5} />}>
              {route.kind === "broadcasts" ||
              route.kind === "broadcast-new" ||
              route.kind === "broadcast" ? (
                <BroadcastsRouter route={route} />
              ) : route.kind === "event" ? (
                <EventSectionScreen section={route.section} />
              ) : null}
            </Suspense>
          </ConsoleEventProvider>
        )}
      </StateGate>
    </ConsoleShell>
  )
}

function EventSectionScreen({ section }: { section: Exclude<EventSection, "broadcasts"> }) {
  switch (section) {
    case "overview":
      return <OverviewScreen />
    case "page":
      return <PageBuilderScreen />
    case "tickets":
      return <TicketsScreen />
    case "attendees":
      return <AttendeesScreen />
    case "checkin":
      return <CheckinScreen />
    case "analytics":
      return <AnalyticsScreen />
    case "team":
      return <TeamScreen />
    case "settings":
      return <SettingsScreen />
  }
}

