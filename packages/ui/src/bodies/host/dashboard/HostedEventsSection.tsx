import React, { useCallback, useMemo } from "react"
import { View } from "react-native"
import type { CleanupMemberRole } from "@civfix/contract"
import { MIN_TOUCH_TARGET, makeThemedStyles } from "../../../theme"
import { Text, TextLink } from "../../../typography"
import { EmptyState, SegmentedControl, SkeletonGroup, SkeletonList } from "../../../primitives"
import { hostedEventRows } from "../../../data/hooks/host"
import type { useMyHostedEvents } from "../../../data/hooks/host"
import { useT } from "../../../i18n"
import { HostedEventRow } from "./HostedEventRow"
import { hostedEventPhase } from "./dashboardModel"
import type { HostedEventHandler, HostedEventNav } from "./useHostedEventNav"

export type EventWindow = "upcoming" | "past"

const EVENT_WINDOWS: readonly EventWindow[] = ["upcoming", "past"]

type HostedEventsQuery = ReturnType<typeof useMyHostedEvents>

export interface HostedEventsSectionProps {
  eventWindow: EventWindow
  onWindowChange: (eventWindow: EventWindow) => void
  upcoming: HostedEventsQuery
  past: HostedEventsQuery
  now: Date
  nav: HostedEventNav
  onDuplicate: HostedEventHandler
}

export function HostedEventsSection({
  eventWindow,
  onWindowChange,
  upcoming,
  past,
  now,
  nav,
  onDuplicate,
}: HostedEventsSectionProps) {
  const styles = useStyles()
  const { t } = useT("event-dashboard")
  const { t: tEnums } = useT("enums")
  const hosted = eventWindow === "past" ? past : upcoming
  const events = useMemo(() => hostedEventRows(hosted.data?.pages), [hosted.data])

  const roleLabel = useCallback(
    (role: CleanupMemberRole) => tEnums(`cleanupMemberRole.${role}`),
    [tEnums],
  )

  return (
    <View style={styles.section}>
      <SegmentedControl
        label={t("events.label")}
        selected={eventWindow}
        onSelect={(key) => onWindowChange(key as EventWindow)}
        options={EVENT_WINDOWS.map((key) => ({ key, label: t(`events.${key}`) }))}
      />

      {hosted.isError ? (
        <EmptyState
          kind="error"
          variant="inline"
          title={t("events.error_title")}
          body={t("events.error_body")}
          onRetry={() => void hosted.refetch()}
        />
      ) : hosted.isPending ? (
        <SkeletonGroup>
          <SkeletonList kind="event" rows={3} />
        </SkeletonGroup>
      ) : events.length === 0 ? (
        <Text variant="footnote" style={styles.empty}>{t(`events.empty_${eventWindow}`)}</Text>
      ) : (
        <View>
          {events.map((event) => (
            <HostedEventRow
              key={event.id}
              event={event}
              window={eventWindow}
              roleLabel={roleLabel}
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
          ))}
        </View>
      )}

      {hosted.hasNextPage ? (
        <View style={styles.moreRow}>
          <TextLink
            variant="footnoteStrong"
            standalone
            accessibilityLabel={t("events.show_more")}
            disabled={hosted.isFetchingNextPage}
            onPress={() => {
              if (!hosted.isFetchingNextPage) void hosted.fetchNextPage()
            }}
          >
            {hosted.isFetchingNextPage ? t("events.loading_more") : t("events.show_more")}
          </TextLink>
        </View>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  section: {
    gap: t.space["3"],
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
