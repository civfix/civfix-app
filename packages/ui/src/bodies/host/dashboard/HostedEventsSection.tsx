import React, { useMemo, useState } from "react"
import { View } from "react-native"
import { MIN_TOUCH_TARGET, makeThemedStyles } from "../../../theme"
import { Text, TextLink } from "../../../typography"
import { EmptyState, SectionHeader, SkeletonGroup, SkeletonList } from "../../../primitives"
import { hostedEventRows } from "../../../data/hooks/host"
import type { useMyHostedEvents } from "../../../data/hooks/host"
import { useT } from "../../../i18n"
import { HostedEventRow } from "./HostedEventRow"
import { hostedEventPhase } from "./dashboardModel"
import type { HostedEventHandler, HostedEventNav } from "./useHostedEventNav"

export type EventWindow = "upcoming" | "past"

type HostedEventsQuery = ReturnType<typeof useMyHostedEvents>

export interface HostedEventsSectionProps {
  upcoming: HostedEventsQuery
  past: HostedEventsQuery
  now: Date
  nav: HostedEventNav
  onDuplicate: HostedEventHandler
}

const PAST_PREVIEW = 3

/**
 * One list instead of an Upcoming / Past switch: what is coming up, then the three most recent past events (the
 * ones a host still logs hours for or duplicates), with the rest one tap away. Nothing a host needs this week
 * sits behind a tab.
 */
export function HostedEventsSection({
  upcoming,
  past,
  now,
  nav,
  onDuplicate,
}: HostedEventsSectionProps) {
  const styles = useStyles()
  const { t } = useT("event-dashboard")
  const [allPast, setAllPast] = useState(false)
  const upcomingRows = useMemo(() => hostedEventRows(upcoming.data?.pages), [upcoming.data])
  const pastRows = useMemo(() => hostedEventRows(past.data?.pages), [past.data])
  const shownPast = allPast ? pastRows : pastRows.slice(0, PAST_PREVIEW)

  const rows = (list: typeof upcomingRows, window: EventWindow) =>
    list.map((event) => (
      <HostedEventRow
        key={event.id}
        event={event}
        window={window}
        live={hostedEventPhase(event, now) === "live"}
        now={now}
        onOpen={nav.onOpenEvent}
        onCheckIn={nav.onCheckIn}
        onHostTools={nav.onHostTools}
        onOpenChat={nav.onOpenChat}
        onAnnounce={nav.onAnnounce}
        onDuplicate={onDuplicate}
        onEdit={nav.onEdit}
      />
    ))

  if (upcoming.isError || past.isError) {
    return (
      <EmptyState
        kind="error"
        variant="inline"
        title={t("events.error_title")}
        body={t("events.error_body")}
        onRetry={() => {
          void upcoming.refetch()
          void past.refetch()
        }}
      />
    )
  }

  if (upcoming.isPending) {
    return (
      <SkeletonGroup>
        <SkeletonList kind="event" rows={3} />
      </SkeletonGroup>
    )
  }

  const morePast = pastRows.length > PAST_PREVIEW && !allPast
  return (
    <View style={styles.section}>
      <View>
        <SectionHeader title={t("events.upcoming")} />
        {upcomingRows.length === 0 ? (
          <Text variant="footnote" style={styles.empty}>{t("events.empty_upcoming")}</Text>
        ) : (
          rows(upcomingRows, "upcoming")
        )}
        {upcoming.hasNextPage ? (
          <MoreLink
            label={upcoming.isFetchingNextPage ? t("events.loading_more") : t("events.show_more")}
            disabled={upcoming.isFetchingNextPage}
            onPress={() => {
              if (!upcoming.isFetchingNextPage) void upcoming.fetchNextPage()
            }}
          />
        ) : null}
      </View>

      {pastRows.length > 0 ? (
        <View>
          <SectionHeader title={t("events.past")} />
          {rows(shownPast, "past")}
          {morePast || (allPast && past.hasNextPage) ? (
            <MoreLink
              label={past.isFetchingNextPage ? t("events.loading_more") : t("events.show_more")}
              disabled={past.isFetchingNextPage}
              onPress={() => {
                if (!allPast) setAllPast(true)
                else if (!past.isFetchingNextPage) void past.fetchNextPage()
              }}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

function MoreLink({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  const styles = useStyles()
  return (
    <View style={styles.moreRow}>
      <TextLink variant="footnoteStrong" standalone accessibilityLabel={label} disabled={disabled} onPress={onPress}>
        {label}
      </TextLink>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  section: {
    gap: t.space["6"],
  },
  empty: {
    color: t.colors.text2,
    paddingVertical: t.space["2"],
  },
  moreRow: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TOUCH_TARGET,
  },
}))
