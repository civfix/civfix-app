"use client"

import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import type { UseQueryResult } from "@tanstack/react-query"
import { ANALYTICS_SUPPRESSION_K } from "@civfix/contract"
import type {
  AnalyticsRange,
  EventAnalyticsBroadcastsResponse,
  EventAnalyticsCheckinsResponse,
  EventAnalyticsOverviewResponse,
  EventAnalyticsRegistrationsResponse,
  EventAnalyticsSourcesResponse,
  Panel,
} from "@civfix/contract"
import {
  panelIsBlank,
  seriesHasSuppressedPoints,
  seriesValuesForChart as seriesValues,
  visibleRows,
  weekDayLabel,
} from "@civfix/contract/host"
import { useApi } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"
import type { Translate } from "@civfix/ui/i18n"

import { useConsoleUrlState } from "@/components/console/url-state"
import { useGate } from "@/components/console/query-state"
import { LoadingState, StateGate } from "@/components/console/states"
import { SegmentedControl } from "@/components/console/forms/segmented-control"
import { ConsoleButton } from "@/components/console/button"
import {
  FunnelRibbon,
  HBarRanked,
  Histogram,
  LineArea,
  StackedBars,
} from "@/components/console/charts"
import { csvFilename, downloadCsv, provenanceRows } from "@/components/console/export"
import type { CsvRow } from "@/components/console/export"

import { useConsoleEvent } from "../console-context"
import { consoleKeys } from "../console-keys"
import { EMPTY_VALUE, useConsoleFormat } from "../format"
import { PanelSuppressed, SuppressionNote } from "./analytics-value"

const RANGES: readonly AnalyticsRange[] = ["7d", "30d", "90d", "all"]
const TABS = ["registration", "attendance", "messaging", "page"] as const
type AnalyticsTab = (typeof TABS)[number]

function isRange(value: string | undefined): value is AnalyticsRange {
  return value !== undefined && (RANGES as readonly string[]).includes(value)
}

function isTab(value: string | undefined): value is AnalyticsTab {
  return value !== undefined && (TABS as readonly string[]).includes(value)
}

function PanelBars({
  panel,
  title,
  summary,
  k,
}: {
  panel: Panel
  title: string
  summary: string
  k: number
}) {
  const format = useConsoleFormat()
  const rows = visibleRows(panel)
  return (
    <div>
      <h3 className="mb-token-2 text-caption font-bold text-console-ink-3">
        {title}
      </h3>
      {panelIsBlank(panel) ? (
        <PanelSuppressed k={k} />
      ) : (
        <HBarRanked
          summary={summary}
          items={rows.map((row) => ({
            id: row.key,
            label: row.label,
            value: row.value ?? 0,
            valueLabel: format.number(row.value ?? 0),
          }))}
        />
      )}
    </div>
  )
}

/** A series has something to chart when any point is above zero or hidden for privacy (which means some). */
function seriesHasData(series: readonly { value: number | null; suppressed: boolean }[]): boolean {
  return series.some((point) => point.suppressed || (point.value ?? 0) > 0)
}

function overviewHasFunnel(data: EventAnalyticsOverviewResponse): boolean {
  return (data.kpis.registered ?? 1) > 0 && data.funnel.some((step) => (step.value ?? 0) > 0)
}

function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="text-footnote text-console-ink-2">{children}</p>
}

/**
 * The event's totals as one sentence, the way the app's Analytics page says them: tiles of "0" and "-"
 * compared nothing, and the rate tile repeated the two numbers beside it.
 */
function OverviewLine({ data, k }: { data: EventAnalyticsOverviewResponse; k: number }) {
  const { t } = useT("host-analytics")
  const registered = data.kpis.registered
  const checkedIn = data.kpis.checkedIn ?? 0
  const views = data.kpis.pageViews ?? 0
  const parts = [
    registered === null ? t("summary.signups_hidden", { k }) : t("summary.signups", { count: registered }),
    registered !== null && registered > 0 && checkedIn > 0
      ? t("summary.checked_in_count", { checkedIn, signups: registered })
      : null,
    views > 0 ? t("summary.page_views", { count: views }) : null,
  ].filter(Boolean)
  return <p className="text-title3 font-semibold text-console-ink">{parts.join(" · ")}</p>
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-md bg-console-surface p-token-4">
      <h2 className="mb-token-3 text-headline font-semibold text-console-ink">{title}</h2>
      {children}
    </section>
  )
}

interface AnalyticsTabData {
  registration: EventAnalyticsRegistrationsResponse | undefined
  attendance: EventAnalyticsCheckinsResponse | undefined
  messaging: EventAnalyticsBroadcastsResponse | undefined
  page: EventAnalyticsSourcesResponse | undefined
}

function analyticsCsvBody(tab: AnalyticsTab, data: AnalyticsTabData, t: Translate): CsvRow[] {
  switch (tab) {
    case "registration": {
      const registrations = data.registration
      if (!registrations) return []
      return [
        [t("csv.day"), t("csv.registrations"), t("csv.cumulative")],
        ...registrations.series.map((point, index) => [
          point.day,
          point.value,
          registrations.cumulative[index]?.value ?? null,
        ]),
      ]
    }
    case "attendance":
      if (!data.attendance) return []
      return [
        [t("csv.minute_offset"), t("csv.arrivals")],
        ...data.attendance.arrivals.map((point) => [point.day, point.value]),
      ]
    case "messaging":
      if (!data.messaging) return []
      return [
        [t("csv.channel"), t("csv.sent"), t("csv.failed"), t("csv.suppressed")],
        ...data.messaging.byChannel.map((row) => [row.channel, row.sent, row.failed, row.suppressed]),
      ]
    case "page":
      if (!data.page) return []
      return [
        [t("csv.day"), t("csv.page_views")],
        ...data.page.pageViews.map((point) => [point.day, point.value]),
      ]
  }
}

function AnalyticsTabGate<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>
  children: (data: T) => ReactNode
}) {
  const gate = useGate(query)
  return (
    <StateGate {...gate} onRetry={() => void query.refetch()} skeleton={<LoadingState shape="chart" count={2} />}>
      {query.data ? children(query.data) : null}
    </StateGate>
  )
}

export function AnalyticsScreen() {
  const { t } = useT("host-analytics")
  const api = useApi()
  const format = useConsoleFormat()
  const { eventId, event } = useConsoleEvent()
  const { params, set } = useConsoleUrlState()

  const range: AnalyticsRange = isRange(params.range) ? params.range : "30d"
  const tab: AnalyticsTab = isTab(params.tab) ? params.tab : "registration"

  const overview = useQuery<EventAnalyticsOverviewResponse>({
    queryKey: consoleKeys.analytics(eventId, "overview", range),
    queryFn: () => api.eventAnalyticsOverview({ id: eventId, range }),
    retry: false,
  })
  const registrations = useQuery<EventAnalyticsRegistrationsResponse>({
    queryKey: consoleKeys.analytics(eventId, "registrations", range),
    enabled: tab === "registration",
    queryFn: () => api.eventAnalyticsRegistrations({ id: eventId, range }),
    retry: false,
  })
  const checkins = useQuery<EventAnalyticsCheckinsResponse>({
    queryKey: consoleKeys.analytics(eventId, "checkins", range),
    enabled: tab === "attendance",
    queryFn: () => api.eventAnalyticsCheckins({ id: eventId, range }),
    retry: false,
  })
  const broadcasts = useQuery<EventAnalyticsBroadcastsResponse>({
    queryKey: consoleKeys.analytics(eventId, "broadcasts", range),
    enabled: tab === "messaging",
    queryFn: () => api.eventAnalyticsBroadcasts({ id: eventId, range }),
    retry: false,
  })
  const sources = useQuery<EventAnalyticsSourcesResponse>({
    queryKey: consoleKeys.analytics(eventId, "sources", range),
    enabled: tab === "page",
    queryFn: () => api.eventAnalyticsSources({ id: eventId, range }),
    retry: false,
  })

  const overviewGate = useGate(overview)
  const k = overview.data?.k ?? ANALYTICS_SUPPRESSION_K
  const rangeApplies = tab !== "attendance"
  const tabQueries = {
    registration: registrations,
    attendance: checkins,
    messaging: broadcasts,
    page: sources,
  } satisfies Record<AnalyticsTab, UseQueryResult<{ generatedAt: string }>>
  const tabQuery = tabQueries[tab]

  const exportCurrent = () => {
    const labels = {
      source: t("csv.source"),
      reference: t("csv.reference"),
      generatedAt: t("csv.generated_at"),
      filters: t("csv.filters"),
      none: t("csv.none"),
      suppression: t("csv.suppression_k"),
      note: t("csv.note"),
    }
    const generatedAt =
      tabQuery.data?.generatedAt ?? overview.data?.generatedAt ?? new Date().toISOString()
    const head = provenanceRows({
      title: t("csv.title", { event: event.title ?? "", tab: t(`tab.${tab}`) }),
      reference: event.referenceCode ?? null,
      generatedAt,
      generatedAtLabel: format.dateTime(generatedAt),
      filters: [
        {
          label: t("range.label"),
          value: rangeApplies ? t(`range.${range}`) : t("range.whole_event"),
        },
      ],
      suppressed: true,
      suppressionK: k,
      notes: [t("csv.k_note", { k })],
      labels,
    })

    const body = analyticsCsvBody(tab, {
      registration: registrations.data,
      attendance: checkins.data,
      messaging: broadcasts.data,
      page: sources.data,
    }, t)

    downloadCsv(csvFilename([event.title ?? "event", tab], new Date()), [...head, ...body])
  }

  return (
    <div className="flex flex-col gap-token-5">
      <div className="flex flex-wrap items-center justify-between gap-token-3">
        <SegmentedControl
          label={t("tab.label")}
          value={tab}
          onChange={(value) => set({ tab: value })}
          options={TABS.map((value) => ({ value, label: t(`tab.${value}`) }))}
        />
        <div className="flex items-center gap-token-2">
          {rangeApplies ? (
            <SegmentedControl
              size="sm"
              label={t("range.label")}
              value={range}
              onChange={(value) => set({ range: value })}
              options={RANGES.map((value) => ({ value, label: t(`range.${value}`) }))}
            />
          ) : (
            <p className="text-caption text-console-ink-3">{t("range.whole_event")}</p>
          )}
          <ConsoleButton
            variant="outline"
            size="sm"
            disabled={!tabQuery.data}
            onClick={exportCurrent}
          >
            {t("export_csv")}
          </ConsoleButton>
        </div>
      </div>

      <StateGate
        {...overviewGate}
        onRetry={() => void overview.refetch()}
        skeleton={<LoadingState shape="kpi" count={2} />}
      >
        {overview.data ? (
          <>
            <OverviewLine data={overview.data} k={k} />
            {overviewHasFunnel(overview.data) ? (
              <FunnelRibbon
                summary={t("funnel.a11y")}
                stages={overview.data.funnel.map((step, index) => ({
                  id: step.step,
                  label: t(`kpi.${step.step}`, { defaultValue: step.label }),
                  value: step.value === null ? EMPTY_VALUE : format.number(step.value),
                  tone: index === 0 ? "sky" : index === overview.data!.funnel.length - 1 ? "moss" : "neutral",
                }))}
              />
            ) : null}
            {overviewHasFunnel(overview.data) ? <SuppressionNote k={k} /> : null}
          </>
        ) : null}
      </StateGate>

      {tab === "registration" ? (
        <RegistrationTab
          query={registrations}
          k={k}
          none={overview.data?.kpis.registered === 0}
          noCancellations={overview.data?.kpis.cancelled === 0}
        />
      ) : tab === "attendance" ? (
        <AttendanceTab query={checkins} k={k} none={overview.data?.kpis.checkedIn === 0} />
      ) : tab === "messaging" ? (
        <MessagingTab query={broadcasts} />
      ) : (
        <PageTab query={sources} k={k} none={overview.data?.kpis.pageViews === 0} />
      )}
    </div>
  )
}

function RegistrationTab({
  query,
  k,
  none,
  noCancellations,
}: {
  query: UseQueryResult<EventAnalyticsRegistrationsResponse>
  k: number
  noCancellations: boolean
  /** The overview's exact zero: the series alone cannot tell it apart, small counts (zero included) come back hidden. */
  none: boolean
}) {
  const { t } = useT("host-analytics")
  const format = useConsoleFormat()
  const dayLabel = weekDayLabel(format.locale)
  return (
    <AnalyticsTabGate query={query}>
      {(data) => (
        <div className="flex flex-col gap-token-4">
          {none ? <EmptyLine>{t("registration.empty")}</EmptyLine> : null}
          {!none && seriesHasData(data.series) ? (
            <Card title={t("registration.over_time")}>
              <LineArea
                area
                suppressedLabel={t("suppressed.point")}
                summary={t("registration.over_time_a11y")}
                labels={data.series.map((point) => dayLabel(point.day))}
                series={[
                  { id: "new", label: t("registration.new"), values: seriesValues(data.series) },
                  {
                    id: "cumulative",
                    label: t("registration.cumulative"),
                    values: seriesValues(data.cumulative),
                  },
                ]}
              />
              {seriesHasSuppressedPoints(data.series) ? <SuppressionNote k={k} /> : null}
            </Card>
          ) : null}
          {!none && !noCancellations && seriesHasData(data.cancellations) ? (
            <Card title={t("registration.cancellations")}>
              <StackedBars
                suppressedLabel={t("suppressed.point")}
                summary={t("registration.cancellations_a11y")}
                labels={data.cancellations.map((point) => dayLabel(point.day))}
                series={[
                  {
                    id: "cancelled",
                    label: t("registration.cancelled"),
                    values: seriesValues(data.cancellations),
                  },
                ]}
              />
            </Card>
          ) : null}
          {none || (panelIsBlank(data.byTicketType) && panelIsBlank(data.byAudience)) ? null : (
            <Card title={t("registration.breakdowns")}>
              <div className="grid gap-token-4 lg:grid-cols-2">
                <PanelBars
                  panel={data.byTicketType}
                  title={t("registration.by_ticket_type")}
                  summary={t("registration.by_ticket_type")}
                  k={k}
                />
                <PanelBars
                  panel={data.byAudience}
                  title={t("registration.by_audience")}
                  summary={t("registration.by_audience")}
                  k={k}
                />
              </div>
            </Card>
          )}
        </div>
      )}
    </AnalyticsTabGate>
  )
}

function AttendanceTab({
  query,
  k,
  none,
}: {
  query: UseQueryResult<EventAnalyticsCheckinsResponse>
  k: number
  /** The overview's exact zero: the series alone cannot tell it apart, small counts (zero included) come back hidden. */
  none: boolean
}) {
  const { t } = useT("host-analytics")
  const format = useConsoleFormat()
  return (
    <AnalyticsTabGate query={query}>
      {(data) => (
        <div className="flex flex-col gap-token-4">
          {none ? <EmptyLine>{t("attendance.empty")}</EmptyLine> : null}
          {!none && seriesHasData(data.arrivals) ? (
            <Card title={t("attendance.arrivals")}>
              <p className="mb-token-2 text-caption text-console-ink-3">
                {t("attendance.arrivals_hint")}
              </p>
              <Histogram
                summary={t("attendance.arrivals_a11y")}
                valueLabel={t("attendance.arrivals_value")}
                bins={data.arrivals
                  .filter((point) => point.value !== null)
                  .map((point) => ({
                    label: t("attendance.minute", { minutes: point.day }),
                    count: point.value as number,
                  }))}
              />
              {seriesHasSuppressedPoints(data.arrivals) ? <SuppressionNote k={k} /> : null}
              {data.checkInRate.value !== null || data.noShowRate.value !== null ? (
                <p className="mt-token-3 text-body text-console-ink">
                  {[
                    data.checkInRate.value !== null
                      ? t("attendance.check_in_line", { rate: format.percent(data.checkInRate.value) })
                      : null,
                    data.noShowRate.value !== null
                      ? t("attendance.no_show_line", { rate: format.percent(data.noShowRate.value) })
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
            </Card>
          ) : null}
          {none || (panelIsBlank(data.byTicketType) && panelIsBlank(data.bySlot)) ? null : (
            <Card title={t("attendance.breakdowns")}>
              <div className="grid gap-token-4 lg:grid-cols-2">
                <PanelBars
                  panel={data.byTicketType}
                  title={t("attendance.by_ticket_type")}
                  summary={t("attendance.by_ticket_type")}
                  k={k}
                />
                <PanelBars
                  panel={data.bySlot}
                  title={t("attendance.by_slot")}
                  summary={t("attendance.by_slot")}
                  k={k}
                />
              </div>
            </Card>
          )}
        </div>
      )}
    </AnalyticsTabGate>
  )
}

function MessagingTab({ query }: { query: UseQueryResult<EventAnalyticsBroadcastsResponse> }) {
  const { t } = useT("host-analytics")
  const { t: te } = useT("enums")
  const format = useConsoleFormat()
  const dayLabel = weekDayLabel(format.locale)
  return (
    <AnalyticsTabGate query={query}>
      {(data) => (
        <div className="flex flex-col gap-token-4">
          {(data.broadcastsSent ?? 0) === 0 ? (
            <EmptyLine>{t("messaging.empty")}</EmptyLine>
          ) : (
            <p className="text-body text-console-ink">
              {[
                t("messaging.sent_line", { count: data.broadcastsSent ?? 0 }),
                data.recipients !== null ? t("messaging.recipients_line", { count: data.recipients }) : null,
                data.unsubscribes !== null && data.unsubscribes > 0
                  ? t("messaging.unsubscribes_line", { count: data.unsubscribes })
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              <span className="block text-caption text-console-ink-3">{t("messaging.no_tracking")}</span>
            </p>
          )}
          {(data.broadcastsSent ?? 0) === 0 ? null : (
            <>
              <Card title={t("messaging.by_channel")}>
                <StackedBars
                  suppressedLabel={t("suppressed.point")}
                  summary={t("messaging.by_channel_a11y")}
                  labels={data.byChannel.map((row) => te(`broadcastChannel.${row.channel}`))}
                  series={[
                    {
                      id: "sent",
                      label: t("messaging.sent"),
                      values: data.byChannel.map((row) => row.sent),
                    },
                    {
                      id: "failed",
                      label: t("messaging.failed"),
                      values: data.byChannel.map((row) => row.failed),
                    },
                    {
                      id: "suppressed",
                      label: t("messaging.suppressed"),
                      values: data.byChannel.map((row) => row.suppressed),
                    },
                  ]}
                />
              </Card>
              <Card title={t("messaging.over_time")}>
                <LineArea
                  suppressedLabel={t("suppressed.point")}
                  summary={t("messaging.over_time_a11y")}
                  labels={data.series.map((point) => dayLabel(point.day))}
                  series={[
                    { id: "sends", label: t("messaging.sends"), values: seriesValues(data.series) },
                  ]}
                />
              </Card>
            </>
          )}
        </div>
      )}
    </AnalyticsTabGate>
  )
}

function PageTab({
  query,
  k,
  none,
}: {
  query: UseQueryResult<EventAnalyticsSourcesResponse>
  k: number
  /** The overview's exact zero: the series alone cannot tell it apart, small counts (zero included) come back hidden. */
  none: boolean
}) {
  const { t } = useT("host-analytics")
  const format = useConsoleFormat()
  const dayLabel = weekDayLabel(format.locale)
  return (
    <AnalyticsTabGate query={query}>
      {(data) => (
        <div className="flex flex-col gap-token-4">
          {none ? <EmptyLine>{t("page.views_empty")}</EmptyLine> : null}
          {!none && seriesHasData(data.pageViews) ? (
            <Card title={t("page.views")}>
              <LineArea
                area
                suppressedLabel={t("suppressed.point")}
                summary={t("page.views_a11y")}
                labels={data.pageViews.map((point) => dayLabel(point.day))}
                series={[
                  { id: "views", label: t("page.views"), values: seriesValues(data.pageViews) },
                ]}
              />
            </Card>
          ) : null}
          {none || panelIsBlank(data.bySource) ? null : (
            <Card title={t("page.by_source")}>
              <PanelBars
                panel={data.bySource}
                title={t("page.by_source")}
                summary={t("page.by_source")}
                k={k}
              />
            </Card>
          )}
          {data.donationClicks !== null && data.donationClicks > 0 ? (
            <p className="text-body text-console-ink">
              {t("summary.donations", { count: data.donationClicks })}
            </p>
          ) : null}
        </div>
      )}
    </AnalyticsTabGate>
  )
}
