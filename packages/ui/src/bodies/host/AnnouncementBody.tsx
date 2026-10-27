import React, { useCallback } from "react"
import type { CleanupDTO } from "@civfix/contract"
import { View } from "react-native"
import { headingLevel, makeThemedStyles } from "../../theme"
import { Text } from "../../typography"
import { Avatar, EmptyState, Markdown, SkeletonDetail, SkeletonGroup } from "../../primitives"
import { useCleanup } from "../../data/hooks/cleanups"
import { useAnnouncement } from "../../data/hooks/announcements"
import { useRelativeTime, useT } from "../../i18n"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { EventRowView, useEventRole } from "../EventRow"
import {
  announcementByline,
  announcementCounts,
  announcementHeading,
  announcementSentAt,
} from "./announcementModel"

const AVATAR_SIZE = 32

export interface AnnouncementBodyProps {
  id: string
  announcementId: string
}

export function AnnouncementBody({ id, announcementId }: AnnouncementBodyProps) {
  const styles = useStyles()
  const { ScrollView } = useScrollHost()
  const { t } = useT("host-broadcasts")
  const { t: tEnums } = useT("enums")
  const { relative } = useRelativeTime()

  const cleanup = useCleanup(id)
  const query = useAnnouncement(id, announcementId)

  const onOpenEvent = useCallback(() => {
    useNavStore.getState().push({ kind: "cleanup", id })
  }, [id])

  if (query.isPending) {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <SkeletonGroup>
          <SkeletonDetail hero={false} lines={5} rows={0} />
        </SkeletonGroup>
      </ScrollView>
    )
  }

  if (query.isError || !query.data) {
    return (
      <View style={styles.fill}>
        <EmptyState
          kind="error"
          variant="detail"
          title={t("announce.detail_error_title")}
          body={t("announce.detail_error_body")}
          onRetry={() => void query.refetch()}
        />
      </View>
    )
  }

  const announcement = query.data
  const heading = announcementHeading(announcement)
  const byline = announcementByline(announcement, t("announce.byline_host"))
  const counts = announcementCounts(announcement)
  const event = cleanup.data

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* The event it was sent for, as the one event row (it opens the event); once, at the top. */}
      {event ? <AnnouncedEventRow event={event} onPress={onOpenEvent} /> : null}

      <View style={styles.byline}>
        <Avatar
          name={byline.name}
          seed={byline.seed}
          photoUrl={byline.photoUrl}
          gradient={byline.gradient}
          size={AVATAR_SIZE}
          decorative
        />
        <View style={styles.bylineMeta}>
          <Text variant="headline" style={styles.bylineName} numberOfLines={1}>
            {byline.name}
          </Text>
          <Text variant="footnote" numberOfLines={1}>
            {t("announce.sent_when", { when: relative(announcementSentAt(announcement)) })}
          </Text>
        </View>
      </View>

      {heading ? (
        <Text variant="title2" accessibilityRole="header" {...headingLevel(1)} style={styles.title}>
          {heading}
        </Text>
      ) : null}

      <Markdown source={announcement.bodyMd} />

      {counts && announcement.audience ? (
        <Text variant="footnote" style={styles.delivery}>
          {t("announce.delivery_line", {
            audience: tEnums(`broadcastSegmentPhrase.${announcement.audience.kind}`),
            notified: counts.sent,
          })}
        </Text>
      ) : null}
    </ScrollView>
  )
}

/** The event the announcement went to, led by the host's part in it ("Hosting · Sun 9:00 AM"). */
function AnnouncedEventRow({ event, onPress }: { event: CleanupDTO; onPress: () => void }) {
  const role = useEventRole(event)
  return <EventRowView event={event} role={role} showDescription={false} onPress={onPress} />
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["10"],
    gap: t.space["3"],
  },
  byline: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  bylineMeta: {
    flex: 1,
    minWidth: 0,
  },
  bylineName: {
    color: t.colors.text,
  },
  title: {
    marginTop: t.space["1"],
  },
  delivery: {
    marginTop: t.space["2"],
  },
}))
