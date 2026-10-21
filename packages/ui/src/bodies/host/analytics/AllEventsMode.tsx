import React from "react"
import { Pressable, View } from "react-native"
import {
  MAX_HOST_SUMMARY_EVENT_ROWS,
  type BreakdownRow,
  type HostAnalyticsSummaryResponse,
} from "@civfix/contract"
import { visibleValue } from "@civfix/contract/host"
import { focusRingProps, useTheme, webCursor, webHover } from "../../../theme"
import { Text } from "../../../typography"
import { SectionCard } from "../../../primitives"
import { BarChart, barFraction, chartMax } from "../../../charts"
import { EMPTY_VALUE, useT } from "../../../i18n"
import { byEventRowA11y, hasSeriesData, ratePercent, weeklyXLabels } from "../analyticsModel"
import { useWeekLabel } from "../useWeekLabel"
import { BARS_HEIGHT, useAnalyticsStyles } from "./analyticsStyles"
import { seriesBars } from "./chartBars"
import { FractionBar } from "./FractionBar"

export function AllEventsMode({
  data,
  width,
  onPickEvent,
}: {
  data: HostAnalyticsSummaryResponse
  width: number
  onPickEvent: (row: BreakdownRow) => void
}) {
  const styles = useAnalyticsStyles()
  const th = useTheme()
  const { t } = useT("host-analytics")
  const weekLabel = useWeekLabel()
  const held = data.eventsHeld
  const checkIn = held.count > 0 ? ratePercent(held.checkInRate) : null
  const daily = data.signupsDaily
  const rows = data.byEvent.rows.slice(0, MAX_HOST_SUMMARY_EVENT_ROWS)
  const rowMax = chartMax(rows.map(visibleValue))

  return (
    <>
      {/* The range's totals as one sentence a host reads, not five tiles to compare. */}
      <Text variant="body" numeric>
        {data.activity.signups === 0 && held.count === 0 && data.activity.hoursTotal === 0
          ? t("summary.nothing_range")
          : [
          t("summary.signups", { count: data.activity.signups }),
          t("summary.held", { count: held.count }),
          checkIn === null ? null : t("summary.checked_in", { rate: checkIn }),
          t("summary.hours", { hours: Math.round(data.activity.hoursTotal), count: data.activity.hoursVolunteers }),
          data.activity.reportsLinked > 0 ? t("summary.reports", { count: data.activity.reportsLinked }) : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>

      {/* A range with nothing in it is said once, in the sentence above; no boxes that each say "none". */}
      {hasSeriesData(daily) ? (
        <SectionCard label={t("page.signups_over_time")}>
          <BarChart
            bars={seriesBars(daily, th.colors.action)}
            xLabels={weeklyXLabels(daily, weekLabel)}
            width={width}
            height={BARS_HEIGHT}
            labelColor={th.colors.text3}
            accessibilityLabel={t("page.signups_over_time")}
          />
        </SectionCard>
      ) : null}

      {rows.length > 0 ? (
        <SectionCard label={t("page.by_event_section")}>
          <View style={styles.block}>
            {rows.map((row, index) => (
              <EventBarRow
                key={`${index}:${row.key}`}
                row={row}
                max={rowMax}
                onPress={() => onPickEvent(row)}
              />
            ))}
          </View>
        </SectionCard>
      ) : null}

      {hasSeriesData(daily) || rows.length > 0 ? (
        <Text variant="caption" style={styles.privacy}>
          {t("suppressed.note", { k: data.k })}
        </Text>
      ) : null}
    </>
  )
}

function EventBarRow({
  row,
  max,
  onPress,
}: {
  row: BreakdownRow
  max: number
  onPress: () => void
}) {
  const styles = useAnalyticsStyles()
  const { t } = useT("host-analytics")
  const value = visibleValue(row)
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={byEventRowA11y(t, row.label, value)}
      {...focusRingProps}
      style={(state) => [
        styles.eventRow,
        webCursor(),
        state.pressed || webHover(state) ? styles.eventRowHovered : null,
      ]}
    >
      <View style={styles.eventRowHead}>
        <Text variant="caption" numberOfLines={1} style={styles.eventRowLabel}>
          {row.label}
        </Text>
        <Text variant="caption" numberOfLines={1}>
          {value === null ? EMPTY_VALUE : String(value)}
        </Text>
      </View>
      <FractionBar fraction={barFraction(value, max)} ghost={value === null} />
    </Pressable>
  )
}
