import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Platform, RefreshControl, View } from "react-native"
import type { NativeScrollEvent, NativeSyntheticEvent, ViewStyle } from "react-native"
import type { PostDTO } from "@civfix/contract"
import { makeThemedStyles, useLayoutMode, type Theme } from "../theme"
import { Text } from "../typography"
import { iconMap } from "../typography"
import { useAuthState } from "../data"
import { useT } from "../i18n"
import { useHomeFeed } from "../data/hooks/posts"
import { useFeedRealtime } from "../data/hooks/feedRealtime"
import { useNavStore } from "../nav"
import { useScrollHost, type ScrollHostListHandle } from "../shell/ScrollHost"
import { useRefreshControlProps } from "../primitives/useRefreshControlProps"
import { EmptyState } from "../primitives/StateView"
import { useAppPromoStore } from "../promo"
import { HEADER_CONTROL_SIZE } from "../primitives/headerControls"
import { HeaderIconButton } from "./HeaderIconButton"
import { HeaderProfileButton } from "./HeaderProfileButton"
import { PostCard } from "./PostCard"
import { InlineComposer } from "./feed/InlineComposer"
import { useFeedScrollTopStore } from "./feed/feedScrollStore"
import { useFeedLiveStore } from "../data/feedLiveStore"
import { clearsPendingAtOffset } from "../data/feedLiveModel"
import { dedupeById } from "../primitives/listKeys"
import { NewPostsPill } from "./feed/NewPostsPill"
import { PostListSkeleton, PostRowSkeleton } from "./post/PostRowSkeleton"
import {
  POST_LIST_END_REACHED_THRESHOLD,
  buildFeedHeaderModel,
  feedFooterState,
  feedViewState,
} from "./feedModel"

const NO_POSTS: readonly PostDTO[] = []

export function FeedBody() {
  const { FlatList } = useScrollHost()
  const styles = useStyles()
  const refreshSpinner = useRefreshControlProps()
  const { isAuthenticated } = useAuthState()
  const layout = useLayoutMode()
  const isExpanded = layout === "expanded"
  const feed = useHomeFeed()
  useFeedRealtime()
  const pendingNewPosts = useFeedLiveStore((s) => s.pendingNewPostIds.length)
  const { t } = useT("home-feed")
  const headerModel = buildFeedHeaderModel({ isAuthenticated, layout }, t)
  const composeLabel = useT("nav").t("title.post_composer")
  const posts = useMemo(
    () => dedupeById(feed.data?.pages.flatMap((page) => page.items) ?? []),
    [feed.data],
  )
  const state = feedViewState({
    isLoading: feed.isLoading,
    isError: feed.isError,
    postCount: posts.length,
  })

  const findPeople = useCallback(() => useNavStore.getState().push({ kind: "people" }), [])
  const openComposer = useCallback(() => useNavStore.getState().push({ kind: "composer" }), [])
  const refetch = feed.refetch
  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = useCallback(() => {
    setRefreshing(true)
    useFeedLiveStore.getState().clearNewPosts()
    void Promise.resolve(refetch()).finally(() => setRefreshing(false))
  }, [refetch])
  const showNewPosts = useCallback(() => {
    useFeedScrollTopStore.getState().requestScrollTop()
    void refetch()
    useFeedLiveStore.getState().clearNewPosts()
  }, [refetch])
  const onListScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const live = useFeedLiveStore.getState()
    if (clearsPendingAtOffset(event.nativeEvent.contentOffset.y, live.pendingNewPostIds.length)) {
      live.clearNewPosts()
    }
  }, [])
  const fetchNextPage = feed.fetchNextPage
  const hasNextPage = feed.hasNextPage
  const isFetchingNextPage = feed.isFetchingNextPage
  const footerState = feedFooterState({
    state,
    isFetchingNextPage,
    isFetchNextPageError: feed.isFetchNextPageError,
    hasNextPage,
  })
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  const promoHeight = useAppPromoStore((s) => s.cardHeight)

  const listRef = useRef<ScrollHostListHandle | null>(null)
  const scrollTopRequestId = useFeedScrollTopStore((s) => s.requestId)
  const honouredRequestIdRef = useRef(scrollTopRequestId)
  useEffect(() => {
    if (scrollTopRequestId === honouredRequestIdRef.current) return
    honouredRequestIdRef.current = scrollTopRequestId
    listRef.current?.scrollToOffset?.({ offset: 0, animated: true })
  }, [scrollTopRequestId])

  const renderItem = useCallback(({ item }: { item: PostDTO }) => <PostCard post={item} />, [])

  const header = useMemo(
    () => (
      <View>
        <View style={[styles.header, styles.inset]}>
          <Text variant="title1" accessibilityRole="header">
            {headerModel.title}
          </Text>
          <View style={styles.headerActions}>
            {headerModel.showComposer ? (
              <HeaderIconButton icon="Plus" label={composeLabel} onPress={openComposer} />
            ) : null}
            <HeaderProfileButton />
          </View>
        </View>
        {headerModel.showInlineComposer ? (
          <View style={styles.inset}>
            <InlineComposer />
          </View>
        ) : null}
      </View>
    ),
    [styles, headerModel.title, headerModel.showComposer, headerModel.showInlineComposer, composeLabel, openComposer],
  )

  const empty = useMemo(
    () => (
      <View style={styles.emptyFill}>
        {state === "loading" ? (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t("feed.loading")}
            accessibilityState={{ busy: true }}
          >
            <PostListSkeleton />
          </View>
        ) : null}
        {state === "error" ? (
          <EmptyState
            kind="error"
            icon={iconMap.CloudOff}
            title={t("feed.error_title")}
            body={t("feed.error_body")}
            onRetry={() => void refetch()}
          />
        ) : null}
        {state === "empty" && isAuthenticated ? (
          <EmptyState
            icon={iconMap.Newspaper}
            title={t("feed.empty_ready_title")}
            body={t("feed.empty_ready_body")}
            cta={{ label: t("feed.empty_ready_cta"), onPress: findPeople }}
          />
        ) : null}
        {state === "empty" && !isAuthenticated ? (
          <EmptyState icon={iconMap.Newspaper} title={t("feed.empty_ready_title")} body={t("feed.empty_guest_body")} />
        ) : null}
      </View>
    ),
    [state, isAuthenticated, t, refetch, findPeople, styles],
  )

  const footer = useMemo(
    () => (
      <View>
        {footerState === "loading-more" ? <PostRowSkeleton /> : null}
        {footerState === "load-more-failed" ? (
          <View style={styles.inset}>
            <EmptyState
              kind="error"
              variant="inline"
              icon={iconMap.CloudOff}
              title={t("feed.load_more_error")}
              body={t("feed.error_body")}
              onRetry={loadMore}
            />
          </View>
        ) : null}
        {footerState === "caught-up" ? (
          <Text variant="footnote" style={styles.caughtUp}>
            {t("feed.caught_up")}
          </Text>
        ) : null}
        {promoHeight > 0 ? null : <View style={styles.bottomPad} />}
      </View>
    ),
    [footerState, loadMore, promoHeight, t, styles],
  )

  const contentStyle = useMemo(
    () => [
      styles.content,
      isExpanded ? styles.contentExpanded : null,
      promoHeight > 0 ? { paddingBottom: promoHeight + PROMO_CLEARANCE } : null,
    ],
    [isExpanded, promoHeight, styles],
  )

  const refresh = useMemo(
    () => <RefreshControl refreshing={refreshing} onRefresh={onRefresh} {...refreshSpinner} />,
    [refreshing, onRefresh, refreshSpinner],
  )

  const fadeStyle = useMemo(() => [styles.scrollFade, { bottom: promoHeight }], [promoHeight, styles])

  return (
    <View style={styles.scrollHost}>
      <FlatList
        ref={listRef}
        style={styles.scroll}
        contentContainerStyle={contentStyle}
        data={state === "loaded" ? posts : NO_POSTS}
        keyExtractor={postKeyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={POST_LIST_END_REACHED_THRESHOLD}
        onScroll={onListScroll}
        scrollEventThrottle={16}
        refreshControl={refresh}
      />
      <NewPostsPill count={pendingNewPosts} onPress={showNewPosts} />
      {isExpanded && IS_WEB ? <View pointerEvents="none" style={fadeStyle} /> : null}
    </View>
  )
}

const IS_WEB = Platform.OS === "web"

const FEED_SCROLL_FADE_HEIGHT = 24
/** Gap kept between the last row and the floating app-promo card the list pads itself above. */
const PROMO_CLEARANCE = 16
const EMPTY_FILL_MIN_HEIGHT = 300
const webScrollFade = (t: Theme): ViewStyle =>
  IS_WEB
    ? ({
        backgroundImage: `linear-gradient(to bottom, transparent, ${t.colors.bg})`,
      } as unknown as ViewStyle)
    : {}

const useStyles = makeThemedStyles((t) => ({
  scroll: { flex: 1, backgroundColor: t.colors.bg },
  scrollHost: { flex: 1 },
  scrollFade: { position: "absolute", left: 0, right: 0, height: FEED_SCROLL_FADE_HEIGHT, ...webScrollFade(t) },
  content: { flexGrow: 1, paddingTop: t.space["2"], paddingBottom: t.space["10"] },
  contentExpanded: { paddingTop: t.space["4"] },
  inset: { paddingHorizontal: t.space["4"] },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: HEADER_CONTROL_SIZE,
    marginBottom: t.space["3"],
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: t.space["2"] },
  emptyFill: { flexGrow: 1, minHeight: EMPTY_FILL_MIN_HEIGHT },
  caughtUp: { textAlign: "center", paddingVertical: t.space["6"], color: t.colors.text3 },
  bottomPad: { height: t.space["8"] },
}))

const postKeyExtractor = (item: PostDTO): string => item.id
