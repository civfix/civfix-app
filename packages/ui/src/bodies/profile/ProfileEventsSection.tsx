import React from "react"
import { View } from "react-native"
import type { CleanupDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../../theme"
import { Text, iconMap } from "../../typography"
import { Button, EmptyState, SectionHeader } from "../../primitives"
import { useT } from "../../i18n"
import { EventRowView } from "../EventRow"
import type { ProfileEventSplit } from "./profileEventSplit"

/**
 * The "Show more" affordance for the PAST list, wired by the body from `useProfilePastEvents`. Absent on
 * a profile whose inline first page was the whole history (there is no cursor to continue from).
 */
export interface ProfileEventsMore {
  canLoadMore: boolean
  isLoadingMore: boolean
  isError: boolean
  isRetry: boolean
  loadMore: () => void
}

export interface ProfileEventsSectionProps {
  split: ProfileEventSplit
  /** The owner sees an empty Upcoming section with its reason; a visitor only sees sections with events. */
  viewer: "owner" | "public"
  onOpenEvent?: (event: CleanupDTO) => void
  more?: ProfileEventsMore
  /** A row that belongs above the lists (the owner's event dashboard). */
  lead?: React.ReactNode
}

interface RoleRow {
  event: CleanupDTO
  role: string
}

/**
 * One events tab for both profiles: Upcoming, then Past, each a plain list in the shared event row with the
 * person's part ("Hosting", "Went") first on the info line. It replaces a segmented control nested under
 * the profile tabs (S38: one level of view switching) and two separately drawn event rows (S94).
 */
export function ProfileEventsSection({ split, viewer, onOpenEvent, more, lead }: ProfileEventsSectionProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("profile-view")

  const upcoming: RoleRow[] = [
    ...split.upcomingHosting.map((event) => ({ event, role: t("events.role_hosting") })),
    ...split.upcomingGoing.map((event) => ({ event, role: t("events.role_going") })),
  ].sort((a, b) => a.event.scheduledAt.localeCompare(b.event.scheduledAt))
  const past: RoleRow[] = [
    ...split.pastHosted.map((event) => ({ event, role: t("events.role_hosted") })),
    ...split.pastAttended.map((event) => ({ event, role: t("events.role_went") })),
  ].sort((a, b) => b.event.scheduledAt.localeCompare(a.event.scheduledAt))

  const nothing = upcoming.length === 0 && past.length === 0 && !more?.canLoadMore

  const rows = (list: RoleRow[], when: "upcoming" | "past") =>
    list.map(({ event, role }, index) => (
      <EventRowView
        key={`${role}-${event.id}`}
        event={event}
        role={role}
        rsvp={when === "upcoming"}
        divider={index < list.length - 1}
        onPress={onOpenEvent ? () => onOpenEvent(event) : undefined}
      />
    ))

  return (
    <View>
      {lead ? <View style={styles.lead}>{lead}</View> : null}

      {nothing ? (
        <EmptyState
          variant="inline"
          icon={iconMap.Calendar}
          title={viewer === "owner" ? t("events.empty_owner_title") : t("events.empty_public_title")}
          body={viewer === "owner" ? t("events.empty_owner_body") : undefined}
        />
      ) : (
        <>
          {upcoming.length > 0 || viewer === "owner" ? (
            <View style={lead ? styles.section : styles.firstSection}>
              <SectionHeader title={t("events.tab_upcoming")} />
              {upcoming.length > 0 ? (
                rows(upcoming, "upcoming")
              ) : (
                <Text variant="footnote" color={th.colors.text2} style={styles.none}>
                  {t("events.empty_upcoming")}
                </Text>
              )}
            </View>
          ) : null}

          {past.length > 0 || more?.canLoadMore ? (
            <View style={upcoming.length > 0 || viewer === "owner" || lead ? styles.section : styles.firstSection}>
              <SectionHeader title={t("events.tab_past")} />
              {rows(past, "past")}
              {more?.isError ? (
                <Text variant="footnote" color={th.colors.danger} style={styles.none}>
                  {t("events.load_more_error")}
                </Text>
              ) : null}
              {more?.canLoadMore ? (
                <View style={styles.more}>
                  <Button
                    label={more.isRetry ? t("events.load_more_retry") : t("events.load_more")}
                    accessibilityLabel={t("events.load_more_a11y")}
                    variant="secondary"
                    size="compact"
                    loading={more.isLoadingMore}
                    onPress={more.loadMore}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  lead: {
    marginTop: t.space["2"],
  },
  section: {
    marginTop: t.space["5"],
  },
  firstSection: {
    marginTop: t.space["2"],
  },
  none: {
    paddingVertical: t.space["2"],
  },
  more: {
    alignItems: "flex-start",
    paddingTop: t.space["3"],
  },
}))
