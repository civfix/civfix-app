import React from "react"
import { View } from "react-native"
import type { PostDTO } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import { useSaves } from "../data/hooks/posts"
import { useT } from "../i18n"
import { useScrollHost } from "../shell/ScrollHost"
import { EmptyState } from "../primitives/StateView"
import { PostCard } from "./PostCard"
import { POST_LIST_END_REACHED_THRESHOLD } from "./feedModel"
import { PostListSkeleton, PostRowSkeleton } from "./post/PostRowSkeleton"
import { ProfileTimelineLane } from "./profile/ProfileTimelineLane"

/** The reader's saved posts, drawn with the feed's own row; more load as the list nears its end. */
export function SavedPostsBody() {
  const styles = useStyles()
  const { t } = useT("home-feed")
  const { FlatList } = useScrollHost()
  const query = useSaves()
  const items = React.useMemo(
    () => (query.data?.pages ?? []).flatMap((page) => page.items),
    [query.data],
  )
  const { fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError, refetch } = query
  const loadMore = React.useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  const renderItem = React.useCallback(({ item }: { item: PostDTO }) => <PostCard post={item} unsavable />, [])
  const keyExtractor = React.useCallback((item: PostDTO) => item.id, [])

  const empty = query.isLoading ? (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t("saved.loading")}>
      <PostListSkeleton />
    </View>
  ) : query.isError ? (
    <EmptyState
      kind="error"
      icon={iconMap.CloudOff}
      title={t("saved.error")}
      body={t("feed.error_body")}
      onRetry={() => void refetch()}
    />
  ) : (
    <EmptyState icon={iconMap.Bookmark} title={t("saved.empty_title")} body={t("saved.empty")} />
  )

  const footer = isFetchingNextPage ? (
    <PostRowSkeleton />
  ) : isFetchNextPageError ? (
    <View style={styles.inset}>
      <EmptyState kind="error" variant="inline" title={t("saved.load_more_error")} onRetry={loadMore} />
    </View>
  ) : null

  return (
    <FlatList
      style={styles.root}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={items.length > 0 ? <ProfileTimelineLane bleed={0}>{null}</ProfileTimelineLane> : null}
      ListEmptyComponent={empty}
      ListFooterComponent={footer}
      showsVerticalScrollIndicator={false}
      onEndReached={loadMore}
      onEndReachedThreshold={POST_LIST_END_REACHED_THRESHOLD}
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.bg },
  content: { flexGrow: 1, paddingBottom: t.space["8"] },
  inset: { paddingHorizontal: t.space["4"] },
}))
