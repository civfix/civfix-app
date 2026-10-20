import React from "react"
import type { GetEventAnalyticsResponse } from "@civfix/contract"
import { Text } from "../../../typography"
import { SectionCard } from "../../../primitives"
import { useT } from "../../../i18n"
import {
  comparisonVisible,
  ratePercent,
  wholeEventCheckedIn,
  wholeEventSignups,
} from "../analyticsModel"
import { useAnalyticsStyles } from "./analyticsStyles"
import { ComparisonSection } from "./ComparisonSection"
import { EventDaySection } from "./EventDaySection"
import { FunnelSection } from "./FunnelSection"
import { ImpactSection } from "./ImpactSection"
import { SignupsSection } from "./SignupsSection"
import { SlotsSection } from "./SlotsSection"
import { SourcesSection } from "./SourcesSection"

export function SingleEventMode({
  data,
  days,
  now,
}: {
  data: GetEventAnalyticsResponse
  days: number | null
  now: number
}) {
  const styles = useAnalyticsStyles()
  const { t } = useT("host-analytics")

  return (
    <>
      <KpiLine data={data} />

      <SectionCard label={t("page.signups_section")}>
        <SignupsSection data={data} days={days} now={now} />
      </SectionCard>

      <SectionCard label={t("page.funnel_section")}>
        <FunnelSection data={data} />
      </SectionCard>

      <SourcesSection panel={data.signups.bySource} pageViews={data.kpis.pageViews} rate={data.rates.viewToSignup} />

      <SlotsSection data={data} />

      <SectionCard label={t("page.event_day_section")}>
        <EventDaySection data={data} />
      </SectionCard>

      <SectionCard label={t("page.impact_section")}>
        <ImpactSection data={data} />
      </SectionCard>

      {comparisonVisible(data) ? <ComparisonSection data={data} /> : null}

      <Text variant="caption" style={styles.privacy}>
        {t("suppressed.note", { k: data.k })}
      </Text>
    </>
  )
}

/**
 * The event's numbers as sentences: sign-ups always; check-in and hours once the event day is over (before
 * it they would read "-"); page views and donation-link opens only when there are some.
 */
function KpiLine({ data }: { data: GetEventAnalyticsResponse }) {
  const { t } = useT("host-analytics")
  const checkIn = ratePercent(data.rates.checkIn)
  const pre = data.phase === "upcoming"
  const views = data.kpis.pageViews ?? 0
  const donations = data.kpis.donationClicks ?? 0
  const signups = wholeEventSignups(data)
  const lines = [
    signups === null ? t("kpi.not_enough") : t("summary.signups", { count: signups }),
    views > 0 ? t("summary.page_views", { count: views }) : null,
    pre
      ? t("summary.after_event")
      : checkIn === null
        ? null
        : t("summary.checked_in_of", { checkedIn: wholeEventCheckedIn(data) ?? 0, signups: signups ?? 0, rate: checkIn }),
    pre ? null : t("summary.hours", { hours: Math.round(data.kpis.hoursTotal ?? 0), count: data.kpis.hoursVolunteers ?? 0 }),
    donations > 0 ? t("summary.donations", { count: donations }) : null,
  ].filter(Boolean)
  return (
    <Text variant="body" numeric>
      {lines.join(" · ")}
    </Text>
  )
}
