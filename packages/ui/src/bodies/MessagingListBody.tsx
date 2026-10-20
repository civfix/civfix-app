import React, { useCallback, useEffect, useMemo, useState } from "react"
import { View, ActivityIndicator, RefreshControl, StyleSheet } from "react-native"
import type { MessageThreadDTO } from "@civfix/contract"
import { makeThemedStyles, useLayoutMode, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import {
  EmptyState,
  ListBodyEmpty,
  ListSearchField,
  SignInPrompt,
  useToast,
  useRefreshControlProps,
  closeOpenSwipeActions,
  useListBodyStyles,
  useListEndReached,
} from "../primitives"
import { useThreads, useAuthState, useRequireAuth, useToggleMute, useMarkThreadRead, useHideConversation } from "../data"
import type { ThreadRoomVars } from "../data"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { HEADER_CONTROL_SIZE } from "../primitives/headerControls"
import { HeaderIconButton } from "./HeaderIconButton"
import { HeaderProfileButton } from "./HeaderProfileButton"
import { matchesThreadQuery } from "./messagesListModel"
import { idKeyExtractor } from "../primitives/listKeys"
import { openThread, openNewMessage } from "../nav/verbs"
import { ThreadRow } from "./inbox/ThreadRow"
import { ROW_GUTTER } from "./inbox/inboxLayout"

const EMPTY_FILL_MIN_HEIGHT = 300
const SEARCH_FIELD_FLUSH = { marginTop: 0 }

function InboxHeader({ showCompose }: { showCompose: boolean }) {
  const styles = useStyles()
  const { t } = useT("nav")
  return (
    <View style={styles.header}>
      <Text variant="title1" accessibilityRole="header">
        {t("tab.messages")}
      </Text>
      <View style={styles.headerActions}>
        {showCompose ? <ComposeButton /> : null}
        <HeaderProfileButton />
      </View>
    </View>
  )
}

function ComposeButton() {
  const { t } = useT("messages-list")
  return <HeaderIconButton icon="SquarePen" label={t("new_menu.a11y")} onPress={openNewMessage} />
}

function ThreadSeparator() {
  const styles = useStyles()
  return <View style={styles.separator} />
}

function InboxEmptyState({
  signedOut,
  loading,
  error,
  searchQuery,
  onSignIn,
  onRetry,
  onClearSearch,
}: {
  signedOut: boolean
  loading: boolean
  error: boolean
  searchQuery: string | null
  onSignIn: () => void
  onRetry: () => void
  onClearSearch: () => void
}) {
  const styles = useStyles()
  const { t } = useT("messages-list")
  if (signedOut) {
    return (
      <View style={styles.emptyFill}>
        <SignInPrompt
          icon={iconMap.MessageCircle}
          title={t("signed_out.title")}
          body={t("signed_out.body")}
          onSignIn={onSignIn}
        />
      </View>
    )
  }
  if (loading || error || searchQuery !== null) {
    return (
      // The inbox's rows carry their own gutter, so a state placed inline under the field needs it too.
      <View style={searchQuery !== null && !loading && !error ? styles.inlineState : styles.emptyFill}>
        <ListBodyEmpty
          phase={loading ? "loading" : error ? "error" : "noMatch"}
          skeleton="person"
          skeletonRows={8}
          onRetry={onRetry}
          noMatchPlacement="inline"
          copy={{
            error: { title: t("error.title"), body: t("error.body") },
            noMatch: {
              title: t("empty.no_match.title", { query: searchQuery ?? "" }),
              body: t("empty.no_match.body"),
              cta: { label: t("search.clear"), onPress: onClearSearch },
            },
          }}
        />
      </View>
    )
  }
  return (
    <View style={styles.emptyFill}>
      <EmptyState
        icon={iconMap.MessageCircle}
        title={t("empty.title")}
        body={t("empty.body")}
        cta={{ label: t("new_menu.message"), onPress: openNewMessage }}
      />
    </View>
  )
}

export function MessagingListBody() {
  const styles = useStyles()
  const listStyles = useListBodyStyles()
  const th = useTheme()
  const { t } = useT("messages-list")
  const refreshSpinner = useRefreshControlProps()
  const { FlatList } = useScrollHost()
  const expanded = useLayoutMode() === "expanded"
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const query = useThreads()
  const [search, setSearch] = useState("")
  const q = search.trim().toLowerCase()
  const filtering = q.length > 0

  const dismissSwipe = useCallback(() => {
    closeOpenSwipeActions()
  }, [])
  useEffect(
    () => () => {
      closeOpenSwipeActions()
    },
    [],
  )

  const onPressItem = useCallback((thread: MessageThreadDTO) => openThread(thread), [])

  // One observer per mutation for the whole inbox, not three per mounted row; `mutate` is stable, so the
  // memoized rows keep their props.
  const { mutate: toggleMute } = useToggleMute()
  const { mutate: markRead } = useMarkThreadRead()
  const { mutateAsync: setHidden } = useHideConversation()
  const toast = useToast()
  // Hiding deletes nothing, so it acts at once and offers Undo instead of asking first. The toast is read
  // from the request's promise, so it shows even if the row's menu has already unmounted.
  const hideConversation = useCallback(
    (vars: ThreadRoomVars & { hidden: boolean }) => {
      setHidden(vars).then(
        () =>
          toast.show(t("row.hidden_toast"), {
            variant: "info",
            action: { label: t("row.hide_undo"), onPress: () => void setHidden({ ...vars, hidden: false }).catch(() => {}) },
          }),
        () => toast.show(t("row.hide_error"), { variant: "error" }),
      )
    },
    [setHidden, toast, t],
  )

  const renderItem = useCallback(
    ({ item }: { item: MessageThreadDTO }) => (
      <ThreadRow
        thread={item}
        onPress={onPressItem}
        onToggleMute={toggleMute}
        onMarkRead={markRead}
        onHide={hideConversation}
      />
    ),
    [onPressItem, toggleMute, markRead, hideConversation],
  )

  const threads = useMemo(() => (query.data?.pages ?? []).flatMap((p) => p.items), [query.data])
  const visible = useMemo(
    () => (filtering ? threads.filter((thread) => matchesThreadQuery(thread, q)) : threads),
    [threads, filtering, q],
  )

  const { refetch } = query
  const onEndReached = useListEndReached(query, filtering)

  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = useCallback(() => {
    setRefreshing(true)
    void Promise.resolve(refetch()).finally(() => setRefreshing(false))
  }, [refetch])
  const refresh = useMemo(
    () => (
      <RefreshControl refreshing={refreshing} onRefresh={onRefresh} {...refreshSpinner} />
    ),
    [refreshing, onRefresh, refreshSpinner],
  )

  const showSearch = isAuthenticated && threads.length > 0

  const emptyContent = (
    <InboxEmptyState
      signedOut={!isAuthenticated && !isPending}
      loading={isPending || query.isLoading}
      error={query.isError}
      searchQuery={filtering ? search.trim() : null}
      onSignIn={() => requireAuth(() => {}, { next: "/messages" })}
      onRetry={() => void refetch()}
      onClearSearch={() => setSearch("")}
    />
  )

  return (
    <FlatList
      data={visible}
      keyExtractor={idKeyExtractor}
      style={listStyles.list}
      contentContainerStyle={[styles.content, expanded ? styles.contentExpanded : null]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onScrollBeginDrag={dismissSwipe}
      onEndReachedThreshold={0.4}
      onEndReached={onEndReached}
      refreshControl={isAuthenticated ? refresh : undefined}
      ListHeaderComponent={
        <View style={styles.headerInset} onTouchStart={dismissSwipe}>
          <InboxHeader showCompose={isAuthenticated} />
          {showSearch ? (
            <ListSearchField
              value={search}
              onChangeText={setSearch}
              placeholder={t("search.placeholder")}
              a11yLabel={t("search.a11y")}
              clearA11yLabel={t("search.clear_a11y")}
              autoCapitalize="none"
              clearTarget="slop"
              style={SEARCH_FIELD_FLUSH}
            />
          ) : null}
        </View>
      }
      renderItem={renderItem}
      ItemSeparatorComponent={ThreadSeparator}
      ListFooterComponent={
        !filtering && query.isFetchingNextPage ? (
          <View style={listStyles.footerCentered}>
            <ActivityIndicator color={th.colors.text3} />
          </View>
        ) : null
      }
      ListEmptyComponent={emptyContent}
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  content: {
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
    flexGrow: 1,
  },
  contentExpanded: { paddingTop: t.space["4"] },
  inlineState: {
    paddingHorizontal: ROW_GUTTER,
  },
  emptyFill: {
    flexGrow: 1,
    minHeight: EMPTY_FILL_MIN_HEIGHT,
  },
  headerInset: { paddingHorizontal: ROW_GUTTER },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: HEADER_CONTROL_SIZE,
    marginBottom: t.space["2"],
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  // Gutter to gutter, the rule every flat list in the app draws (PersonRow, notifications).
  separator: {
    marginHorizontal: ROW_GUTTER,
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
  },
}))
