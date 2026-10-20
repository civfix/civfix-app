import React, { useMemo } from "react"
import { View } from "react-native"
import { makeThemedStyles, MIN_TOUCH_TARGET } from "../../theme"
import { TextLink } from "../../typography"
import { EmptyState, SkeletonGroup, SkeletonList } from "../../primitives"
import { useCleanup } from "../../data/hooks/cleanups"
import { announcementRows, useEventAnnouncements } from "../../data/hooks/announcements"
import { cleanupHostStanding, hasHostCapability } from "../../data/hooks/host"
import { useAuthState } from "../../data"
import { useT } from "../../i18n"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { AnnouncementCard } from "./AnnouncementCard"

export function AnnouncementsBody({ id }: { id: string }) {
  const styles = useStyles()
  const { ScrollView } = useScrollHost()
  const { t } = useT("host-broadcasts")

  const cleanup = useCleanup(id)
  const query = useEventAnnouncements(id)
  const rows = useMemo(() => announcementRows(query.data?.pages), [query.data?.pages])
  const viewerId = useAuthState().user?.id ?? null
  const showDelivery = hasHostCapability(cleanupHostStanding(cleanup.data, viewerId), "broadcast")

  if (query.isPending) {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <SkeletonGroup>
          <SkeletonList kind="person" rows={3} />
        </SkeletonGroup>
      </ScrollView>
    )
  }

  if (query.isError) {
    return (
      <View style={styles.fill}>
        <EmptyState
          kind="error"
          variant="detail"
          title={t("announce.list_error_title")}
          body={t("announce.list_error_body")}
          onRetry={() => void query.refetch()}
        />
      </View>
    )
  }

  if (rows.length === 0) {
    return (
      <View style={styles.fill}>
        <EmptyState
          variant="detail"
          title={t("announce.empty")}
          body={t("announce.empty_body")}
          {...(showDelivery
            ? {
                cta: {
                  label: t("announce.send"),
                  onPress: () => useNavStore.getState().push({ kind: "host-announce", id }),
                },
              }
            : {})}
        />
      </View>
    )
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >

      {rows.map((announcement) => (
        <AnnouncementCard
          key={announcement.id}
          announcement={announcement}
          showDelivery={showDelivery}
          onPress={() =>
            useNavStore.getState().push({
              kind: "announcement",
              id,
              announcementId: announcement.id,
            })
          }
        />
      ))}

      {query.hasNextPage ? (
        <View style={styles.moreRow}>
          <TextLink
            variant="footnoteStrong"
            standalone
            accessibilityLabel={t("announce.show_more")}
            disabled={query.isFetchingNextPage}
            onPress={() => {
              if (!query.isFetchingNextPage) void query.fetchNextPage()
            }}
          >
            {query.isFetchingNextPage ? t("announce.loading_more") : t("announce.show_more")}
          </TextLink>
        </View>
      ) : null}
    </ScrollView>
  )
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
  moreRow: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TOUCH_TARGET,
  },
}))
