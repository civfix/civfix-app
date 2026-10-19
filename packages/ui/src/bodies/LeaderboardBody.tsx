import React, { memo, useCallback } from "react"
import { View, StyleSheet, ActivityIndicator } from "react-native"
import type { LeaderboardEntryDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { Avatar, EmptyState, LoadingState } from "../primitives"
import { useJurisdictionLeaderboard } from "../data"
import { useScrollHost } from "../shell/ScrollHost"
import { useLocale, useT } from "../i18n"
import { formatHoursDisplay } from "./formatHours"

const LeaderboardRow = memo(function LeaderboardRow({ entry }: { entry: LeaderboardEntryDTO }) {
  const styles = useStyles()
  const { t } = useT("leaderboard")
  const { locale } = useLocale()
  const hoursLabel = t("hours_unit", { hours: formatHoursDisplay(entry.hours, locale) })
  return (
    <View
      style={styles.row}
      accessibilityRole="text"
      accessibilityLabel={t("row.a11y", {
        rank: entry.rank,
        name: entry.name,
        hours: formatHoursDisplay(entry.hours, locale),
      })}
    >
      <Text variant="title3" style={styles.rank} numberOfLines={1}>
        {entry.rank}
      </Text>
      <Avatar
        name={entry.name}
        seed={entry.userId}
        photoUrl={entry.avatarUrl ?? null}
        gradient={entry.avatar ?? null}
        size={44}
      />
      <View style={styles.meta}>
        <View style={styles.nameRow}>
          <Text variant="headline" style={styles.name} numberOfLines={1}>
            {entry.name}
          </Text>
        </View>
        {entry.handle ? (
          <Text variant="captionStrong" style={styles.handle} numberOfLines={1}>
            @{entry.handle}
          </Text>
        ) : null}
      </View>
      <Text variant="headline" style={styles.hours} numberOfLines={1}>
        {hoursLabel}
      </Text>
    </View>
  )
})

const keyExtractor = (item: LeaderboardEntryDTO) => item.userId

export interface LeaderboardBodyProps {
  geoid: string
}

export function LeaderboardBody({ geoid }: LeaderboardBodyProps) {
  const { FlatList } = useScrollHost()
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("leaderboard")
  const query = useJurisdictionLeaderboard(geoid)

  const pages = query.data?.pages ?? []
  const entries = pages.flatMap((p) => p.entries)
  const jurisdictionName = pages[0]?.jurisdictionName

  const heading = jurisdictionName
    ? t("title", { name: jurisdictionName })
    : t("title_generic")

  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage()
  }, [query])

  const renderItem = useCallback(
    ({ item }: { item: LeaderboardEntryDTO }) => <LeaderboardRow entry={item} />,
    [],
  )

  return (
    <FlatList
      data={entries}
      keyExtractor={keyExtractor}
      style={styles.list}
      contentContainerStyle={entries.length === 0 ? styles.listEmpty : styles.listContent}
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      renderItem={renderItem}
      ListHeaderComponent={
        entries.length > 0 ? (
          <Text variant="captionStrong" style={styles.heading} accessibilityRole="header" numberOfLines={2}>
            {heading}
          </Text>
        ) : null
      }
      ListEmptyComponent={
        query.isLoading ? (
          <LoadingState skeleton="person" rows={8} />
        ) : query.isError ? (
          <EmptyState
            kind="error"
            variant="detail"
            icon={iconMap.CloudOff}
            title={t("error.title")}
            body={t("error.body")}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <EmptyState
            variant="detail"
            icon={iconMap.Award}
            title={t("empty.title")}
            body={t("empty.body")}
          />
        )
      }
      ListFooterComponent={
        entries.length > 0 && query.isFetchingNextPage ? (
          <View style={styles.footer}>
            <ActivityIndicator size="small" color={th.colors.text3} />
          </View>
        ) : null
      }
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: t.space["4"],
    paddingTop: 0,
    paddingBottom: t.space["8"],
  },
  listEmpty: {
    flexGrow: 1,
    paddingHorizontal: t.space["4"],
  },
  heading: {
    color: t.colors.text3,
    marginTop: t.space["3"],
    marginBottom: t.space["2"],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["3"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  rank: {
    width: 26,
    textAlign: "center",
    flexShrink: 0,
    color: t.colors.text3,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  name: {
    flexShrink: 1,
    color: t.colors.text,
  },
  handle: {
    color: t.colors.text3,
    marginTop: t.space.hair,
  },
  hours: {
    flexShrink: 0,
    color: t.colors.text,
  },
  footer: {
    paddingVertical: t.space["4"],
  },
}))
