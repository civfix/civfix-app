import React, { useCallback } from "react"
import { View, ActivityIndicator } from "react-native"
import type { LeaderboardEntryDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { EmptyState, LoadingState } from "../primitives"
import { useAuthState, useJurisdictionLeaderboard } from "../data"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { LeaderboardRow } from "./LeaderboardRow"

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
  const viewerId = useAuthState().user?.id ?? null

  const pages = query.data?.pages ?? []
  const entries = pages.flatMap((p) => p.entries)
  const jurisdictionName = pages[0]?.jurisdictionName

  const scope = jurisdictionName ? t("scope", { name: jurisdictionName }) : null

  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage()
  }, [query])

  const renderItem = useCallback(
    ({ item }: { item: LeaderboardEntryDTO }) => (
      <LeaderboardRow entry={item} emphasis="ink" you={item.userId === viewerId} />
    ),
    [viewerId],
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
        entries.length > 0 && scope ? (
          <Text variant="footnote" color={th.colors.text2} style={styles.scope} numberOfLines={2}>
            {scope}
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
    paddingTop: 0,
    paddingBottom: t.space["8"],
  },
  listEmpty: {
    flexGrow: 1,
    paddingHorizontal: t.space["4"],
  },
  scope: {
    paddingHorizontal: t.space["4"],
    marginTop: t.space["2"],
    marginBottom: t.space["2"],
  },
  footer: {
    paddingVertical: t.space["4"],
  },
}))
