import React, { memo, useCallback, useMemo } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { NotificationDTO, NotificationType } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, useLayoutMode, useTheme, webHover, webTransition, type Theme } from "../theme"
import { Text, Icon, iconMap, type IconName } from "../typography"
import { EmptyState, LoadingState, SignInPrompt } from "../primitives"
import { useNotifications, useMarkNotificationsRead, useAuthState, useRequireAuth } from "../data"
import { useNavStore, entryFromPath, isRootLink } from "../nav"
import { useOpenInternalHref } from "../capabilities"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { idKeyExtractor } from "../primitives/listKeys"
import { useListTimeAgo } from "./useListTimeAgo"

function typeMeta(type: NotificationType, t: Theme): { glyph: IconName; color: string; tint: string } {
  switch (type) {
    case "report_update":
      return { glyph: "MapPin", color: t.colors.text2, tint: t.colors.fill }
    case "cleanup_chat":
      return { glyph: "MessageCircle", color: t.colors.text2, tint: t.colors.fill }
    case "report_chat":
      return { glyph: "MessageCircle", color: t.colors.text2, tint: t.colors.fill }
    case "cleanup_reminder":
      return { glyph: "Calendar", color: t.colors.text2, tint: t.colors.fill }
    case "cleanup_role":
      return { glyph: "Megaphone", color: t.colors.text2, tint: t.colors.fill }
    case "new_follower":
      return { glyph: "UserPlus", color: t.colors.text2, tint: t.colors.fill }
    case "claim_available":
      return { glyph: "Award", color: t.colors.text2, tint: t.colors.fill }
    case "hours_logged":
      return { glyph: "Award", color: t.colors.text2, tint: t.colors.fill }
    case "event_team_invite":
      return { glyph: "ClipboardList", color: t.colors.text2, tint: t.colors.fill }
    case "cleanup_slot":
      return {
        glyph: "ClipboardList",
        color: t.colors.text2,
        tint: t.colors.fill,
      }
    case "system":
    default:
      return { glyph: "Bell", color: t.colors.text2, tint: t.colors.fill }
  }
}

const NotificationRow = memo(function NotificationRow({
  item,
  timeAgo,
  onPress,
}: {
  item: NotificationDTO
  timeAgo: (iso: string) => string
  onPress: (item: NotificationDTO) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("notifications")
  const meta = typeMeta(item.type, th)
  const press = useCallback(() => onPress(item), [onPress, item])
  const a11yDetails = [item.body, timeAgo(item.createdAt)].filter(Boolean)
  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={item.read
        ? [item.title, ...a11yDetails].join(", ")
        : [t("row.unreadSuffix", { title: item.title }), ...a11yDetails].join(", ")}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        webTransition,
        item.read ? null : styles.rowUnread,
        webHover(state) ? (item.read ? styles.rowHovered : styles.rowUnreadHovered) : null,
        state.pressed ? styles.rowPressed : null,
      ]}
    >
      <View style={[styles.thumb, { backgroundColor: meta.tint }]}>
        <Icon icon={iconMap[meta.glyph]} size="md" color={meta.color} />
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTitleRow}>
          {item.read ? null : <View style={styles.unreadDot} />}
          <Text variant="footnoteStrong" style={styles.rowTitle} numberOfLines={2}>
            {item.title}
          </Text>
        </View>
        {item.body ? (
          <Text variant="caption" style={styles.rowSub} numberOfLines={2}>
            {item.body}
          </Text>
        ) : null}
      </View>
      <Text variant="captionStrong" style={styles.rowTime}>{timeAgo(item.createdAt)}</Text>
    </Pressable>
  )
})

export function NotificationsBody() {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("notifications")
  const { t: tNav } = useT("nav")
  const { FlatList } = useScrollHost()
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const query = useNotifications()
  const { refetch: refetchNotifications } = query
  const markRead = useMarkNotificationsRead()
  const notifications = query.data ?? NO_NOTIFICATIONS
  const unreadCount = query.unreadCount
  const timeAgo = useListTimeAgo()

  const showPrefsGear = useLayoutMode() === "expanded"
  const openPrefs = useCallback(() => {
    useNavStore.getState().push({ kind: "notification-prefs" })
  }, [])

  const mutateRead = markRead.mutate
  const markAll = useCallback(() => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id)
    if (unreadIds.length > 0) mutateRead(unreadIds)
  }, [notifications, mutateRead])

  const entryForHref = useOpenInternalHref()?.entryFor ?? entryFromPath
  const onPressItem = useCallback(
    (item: NotificationDTO) => {
      if (!item.read) mutateRead([item.id])
      const entry = entryForHref(item.link)
      if (entry) useNavStore.getState().push(entry)
      else if (isRootLink(item.link)) useNavStore.getState().selectView("home")
    },
    [entryForHref, mutateRead],
  )

  const renderItem = useCallback(
    ({ item }: { item: NotificationDTO }) => (
      <NotificationRow item={item} timeAgo={timeAgo} onPress={onPressItem} />
    ),
    [timeAgo, onPressItem],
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
        <EmptyState
          variant="detail"
          icon={iconMap.BellOff}
          title={t("empty.title")}
          body={t("empty.body")}
        />
      </View>
    )
  }, [isAuthenticated, isPending, query.isLoading, query.isError, refetchNotifications, requireAuth, t, styles])

  return (
    <FlatList
      data={notifications}
      keyExtractor={idKeyExtractor}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        unreadCount > 0 || showPrefsGear ? (
          <View style={styles.head}>
            {unreadCount > 0 ? (
              <Pressable
                onPress={markAll}
                disabled={markRead.isPending}
                accessibilityRole="button"
                accessibilityLabel={t("actions.markAllRead")}
                accessibilityState={{ disabled: markRead.isPending, busy: markRead.isPending }}
                hitSlop={8}
                {...focusRingProps}
                style={({ pressed }) => [
                  styles.markAll,
                  markRead.isPending ? styles.disabled : null,
                  pressed ? styles.pressed : null,
                ]}
              >
                <Icon icon={iconMap.CheckCheck} size="sm" color={th.colors.action} />
                <Text variant="captionStrong" style={styles.markAllText}>{t("actions.markAllRead")}</Text>
              </Pressable>
            ) : null}
            {showPrefsGear ? (
              <Pressable
                onPress={openPrefs}
                accessibilityRole="button"
                accessibilityLabel={tNav("title.notification_prefs")}
                hitSlop={8}
                {...focusRingProps}
                style={({ pressed }) => [styles.prefsGear, pressed ? styles.pressed : null]}
              >
                <Icon icon={iconMap.Settings} size="sm" color={th.colors.text2} />
              </Pressable>
            ) : null}
          </View>
        ) : null
      }
      ListEmptyComponent={emptyContent}
      renderItem={renderItem}
    />
  )
}

const NO_NOTIFICATIONS: readonly NotificationDTO[] = []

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

  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingTop: t.space["2"],
    paddingBottom: t.space["2"],
  },
  markAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space["2"],
  },
  markAllText: {
    color: t.colors.text,
  },
  prefsGear: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["3"],
    paddingHorizontal: t.space["1"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  rowUnread: {
    backgroundColor: t.colors.fill,
    borderRadius: t.radius.md,
    borderBottomColor: "transparent",
  },
  rowHovered: {
    backgroundColor: t.colors.fill,
    borderRadius: t.radius.md,
    borderBottomColor: "transparent",
  },
  rowUnreadHovered: {
    backgroundColor: t.colors.fill,
  },
  rowPressed: {
    backgroundColor: t.colors.fill,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: t.radius.md,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  rowTitle: {
    flex: 1,
    color: t.colors.text,
  },
  rowSub: {
    color: t.colors.text3,
    marginTop: t.space.hair,
  },
  rowTime: {
    flexShrink: 0,
    color: t.colors.text3,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
    flexShrink: 0,
  },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.5 },
}))
