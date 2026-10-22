import React, { memo, useCallback, useMemo, useState } from "react"
import { View, Pressable, RefreshControl, StyleSheet } from "react-native"
import type { NotificationDTO } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../theme"
import { Text, iconMap } from "../typography"
import { Button, EmptyState, LoadingState, RowIcon, SectionHeader, SignInPrompt } from "../primitives"
import { useRefreshControlProps } from "../primitives/useRefreshControlProps"
import { useNotifications, useMarkNotificationsRead, useAuthState, useRequireAuth } from "../data"
import { useNavStore, entryFromPath, isRootLink } from "../nav"
import { useOpenInternalHref } from "../capabilities"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { useTickingListTimeAgo } from "./useListTimeAgo"
import {
  notificationGlyph,
  notificationLines,
  notificationListItems,
  type NotificationListItem,
  type NotificationRowItem,
} from "./notificationsModel"

/**
 * The one notification row: the type as a bare glyph in the leading slot (no tinted tile, S43), the
 * sentence that says what happened, a detail line when the notification has one, and the age at the
 * trailing edge. Unread is carried by the section it sits in ("New"), the sentence's weight and the coral
 * dot under the age (the inbox's unread colour), never by a filled card.
 */
const NotificationRow = memo(function NotificationRow({
  row,
  divider,
  timeAgo,
  onPress,
}: {
  row: NotificationRowItem
  divider: boolean
  timeAgo: (iso: string) => string
  onPress: (row: NotificationRowItem) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("notifications")
  const item = row.notification
  const press = useCallback(() => onPress(row), [onPress, row])
  const lines = notificationLines(item)
  const headline = lines.headline
  // A fold says how many more, as its own sentence under the newest one.
  const detail =
    row.more > 0
      ? t(item.type === "post_repost" ? "row.more_reposts" : "row.more_likes", { count: row.more })
      : lines.detail
  const age = timeAgo(item.createdAt)
  const label = [item.read ? headline : t("row.unreadSuffix", { title: headline }), detail, age]
    .filter(Boolean)
    .join(", ")
  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        divider ? styles.divider : null,
        webTransition,
        webCursor(false),
        webHover(state) || state.pressed ? styles.active : null,
      ]}
    >
      <RowIcon icon={notificationGlyph(item.type)} />
      <View style={styles.copy}>
        <Text variant={item.read ? "body" : "headline"} numberOfLines={2}>
          {headline}
        </Text>
        {detail ? (
          <Text variant="footnote" color={th.colors.text2} numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
      </View>
      <View style={styles.trailing}>
        <Text variant="footnote" numeric color={th.colors.text2}>
          {age}
        </Text>
        {item.read ? null : <View style={styles.unreadDot} />}
      </View>
    </Pressable>
  )
})

const UNREAD_DOT = 8

export function NotificationsBody() {
  const styles = useStyles()
  const { t } = useT("notifications")
  const { FlatList } = useScrollHost()
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const query = useNotifications()
  const { refetch: refetchNotifications } = query
  const markRead = useMarkNotificationsRead()
  const notifications = query.data ?? NO_NOTIFICATIONS
  const timeAgo = useTickingListTimeAgo()
  const refreshSpinner = useRefreshControlProps()
  const [refreshing, setRefreshing] = useState(false)

  const items = useMemo(() => notificationListItems(notifications), [notifications])

  const mutateRead = markRead.mutate
  const markAll = useCallback(() => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id)
    if (unreadIds.length > 0) mutateRead(unreadIds)
  }, [notifications, mutateRead])

  const entryForHref = useOpenInternalHref()?.entryFor ?? entryFromPath
  const onPressItem = useCallback(
    (row: NotificationRowItem) => {
      const item = row.notification
      if (!item.read) mutateRead(row.ids)
      const entry = entryForHref(item.link)
      if (entry) useNavStore.getState().push(entry)
      else if (isRootLink(item.link)) useNavStore.getState().selectView("home")
    },
    [entryForHref, mutateRead],
  )

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    void refetchNotifications().finally(() => setRefreshing(false))
  }, [refetchNotifications])

  const renderItem = useCallback(
    ({ item }: { item: NotificationListItem }) =>
      item.kind === "header" ? (
        <SectionHeader
          title={item.section === "new" ? t("section.new") : t("section.earlier")}
          style={item.first ? styles.firstHeader : styles.laterHeader}
          trailing={
            item.section === "new" ? (
              <Button
                label={t("actions.markAllRead")}
                variant="tertiary"
                edge="end"
                size="compact"
                disabled={markRead.isPending}
                onPress={markAll}
              />
            ) : null
          }
        />
      ) : (
        <NotificationRow row={item} divider={!item.last} timeAgo={timeAgo} onPress={onPressItem} />
      ),
    [t, styles, markRead.isPending, markAll, timeAgo, onPressItem],
  )

  const emptyContent = useMemo(() => {
    if (!isAuthenticated && !isPending) {
      return (
        <View style={styles.emptyFill}>
          <SignInPrompt
            icon={iconMap.Bell}
            variant="detail"
            title={t("signedOut.title")}
            body={t("signedOut.body")}
            onSignIn={() => requireAuth(() => {}, { next: "/notifications" })}
          />
        </View>
      )
    }
    if (isPending || query.isLoading) {
      return <LoadingState skeleton="notification" rows={8} />
    }
    if (query.isError) {
      return (
        <View style={styles.emptyFill}>
          <EmptyState
            kind="error"
            variant="detail"
            icon={iconMap.CloudOff}
            title={t("error.title")}
            body={t("error.body")}
            onRetry={() => void refetchNotifications()}
          />
        </View>
      )
    }
    return (
      <View style={styles.emptyFill}>
        <EmptyState variant="detail" icon={iconMap.Bell} title={t("empty.title")} body={t("empty.body")} />
      </View>
    )
  }, [isAuthenticated, isPending, query.isLoading, query.isError, refetchNotifications, requireAuth, t, styles])

  return (
    <FlatList
      data={items}
      keyExtractor={notificationItemKey}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        isAuthenticated ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} {...refreshSpinner} />
        ) : undefined
      }
      ListEmptyComponent={emptyContent}
      renderItem={renderItem}
    />
  )
}

const NO_NOTIFICATIONS: readonly NotificationDTO[] = []

const notificationItemKey = (item: NotificationListItem) => item.key

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["10"],
    flexGrow: 1,
  },
  emptyFill: {
    flexGrow: 1,
    paddingTop: t.space["8"],
    justifyContent: "center",
  },
  firstHeader: {
    minHeight: 44,
    marginTop: t.space["1"],
    marginBottom: 0,
  },
  laterHeader: {
    minHeight: 44,
    marginTop: t.space["5"],
    marginBottom: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
    minHeight: 64,
    paddingVertical: t.space["3"],
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  active: {
    backgroundColor: t.colors.fill,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
    // Centres the first line of text on the 40pt glyph box beside it.
    paddingTop: t.space["2"] + t.space.hair,
  },
  trailing: {
    flexShrink: 0,
    alignItems: "flex-end",
    gap: t.space["1"],
    paddingTop: t.space["2"] + t.space.hair,
  },
  unreadDot: {
    width: UNREAD_DOT,
    height: UNREAD_DOT,
    borderRadius: UNREAD_DOT / 2,
    backgroundColor: t.colors.action,
  },
}))
