import React, { useCallback, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  View,
  Pressable,
  Animated,
  type AccessibilityActionEvent,
  type PressableStateCallbackType,
} from "react-native"
import type { MessageThreadDTO, ReportDTO } from "@civfix/contract"
import {
  focusRingProps,
  makeThemedStyles,
  hitSlopToTarget,
  space,
  useTheme,
  webHover,
  webTransition,
  WEB_ROW_FOCUS_INSET,
} from "../../theme"
import { Text, Icon, iconMap, type IconName } from "../../typography"
import { ThreadAvatar, PopoverMenu, usePopoverAnchor, useSwipeActions, closeOpenSwipeActions } from "../../primitives"
import type { PopoverMenuItem, AnchorRect } from "../../primitives"
import type { ThreadRoomVars } from "../../data"
import { useT } from "../../i18n"
import { threadRowActions, unreadBadgeLabel, type ThreadRowActionKey } from "../messagesListModel"
import { useRowHover } from "../rowHover"
import { useTickingListTimeAgo } from "../useListTimeAgo"
import { IS_WEB, ROW_AVATAR, ROW_GAP, ROW_GUTTER } from "./inboxLayout"
import { threadRoomId } from "../../data/threadRoom"
import { queryKeys } from "../../data/keys"
import { ReportMark } from "../../map/ReportMark"
import { reportKindLabelKey } from "../../report/categoryLabel"
import { reportThreadFace } from "./reportThreadFace"

type TFn = ReturnType<typeof useT>["t"]

const ROW_PADDING_V = space["3"]
const ROW_MIN_HEIGHT = 64
const ROW_MENU_BUTTON = 32
const ROW_MENU_HIT_SLOP = hitSlopToTarget(ROW_MENU_BUTTON)

/**
 * On web the row's actions button is always mounted (rn-web ignores accessibilityActions, so it is the
 * keyboard and screen-reader path to mute, mark read and hide) but drawn only on hover, focus or while its
 * menu is open, in place of the time and count. A touch browser has no hover: a long press on the row
 * opens the same menu, so the list is not a column of dots.
 */
function rowMenuButtonShown(state: PressableStateCallbackType, hoveredOrOpen: boolean): boolean {
  if (hoveredOrOpen) return true
  return (state as PressableStateCallbackType & { focused?: boolean }).focused === true
}

function previewText(thread: MessageThreadDTO, t: TFn): string {
  const body = thread.last?.trim()
  if (!body) return thread.kind === "dm" ? t("preview.new_conversation") : t("preview.no_messages")
  return thread.lastFromMe ? t("preview.from_me", { text: body }) : body
}

function ThreadRowAction({
  icon,
  label,
  a11yLabel,
  tone,
  onPress,
}: {
  icon: IconName
  label: string
  a11yLabel?: string
  tone: "mute" | "read" | "hide"
  onPress: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      {...focusRingProps}
      style={({ pressed }) => [
        styles.swipeAction,
        tone === "read"
          ? styles.swipeActionRead
          : tone === "hide"
            ? styles.swipeActionHide
            : styles.swipeActionMute,
        pressed ? styles.swipeActionPressed : null,
      ]}
    >
      <Icon icon={iconMap[icon]} size="md" color={th.colors.surface} />
      <Text variant="captionStrong" style={styles.swipeActionLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
}

export const ThreadRow = React.memo(function ThreadRow({
  thread,
  onPress,
  onToggleMute,
  onMarkRead: markRead,
  onHide,
}: {
  thread: MessageThreadDTO
  onPress: (t: MessageThreadDTO) => void
  onToggleMute: (vars: ThreadRoomVars & { muted: boolean }) => void
  onMarkRead: (vars: ThreadRoomVars) => void
  onHide: (vars: ThreadRoomVars & { hidden: boolean }) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("messages-list")
  const timeAgo = useTickingListTimeAgo()
  const { hovered, hoverProps } = useRowHover()
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuFocused, setMenuFocused] = useState(false)
  // While the actions button shows, it takes the time-and-count slot: those keep their layout but go blank,
  // so the button never sits on top of half-visible text.
  const actionsShown = IS_WEB && (hovered || menuOpen || menuFocused)
  const [menuEverOpened, setMenuEverOpened] = useState(false)
  const [anchorRect, setAnchorRect] = useState<AnchorRect | null>(null)
  const { ref: menuRef, measure } = usePopoverAnchor(setAnchorRect)

  const isChannel = thread.channel === true
  const unread = thread.unread > 0
  const muted = thread.muted === true
  const roomId = threadRoomId(thread)
  const roomKind = thread.kind
  const queryClient = useQueryClient()
  const reportFace =
    thread.kind === "report"
      ? reportThreadFace(thread.title, queryClient.getQueryData<ReportDTO>(queryKeys.report(roomId)))
      : null
  const rowTitle = !reportFace
    ? thread.title
    : reportFace.fromReport || !reportFace.category
      ? reportFace.title
      : t("row.report_kind_place", { kind: t(reportKindLabelKey(reportFace.category)), place: reportFace.title })

  const muteLabel = muted ? t("row.action.unmute") : t("row.action.mute")
  const markReadLabel = t("row.action.mark_read")
  const hideLabel = t("row.action.hide")
  const hideA11yLabel = t("row.action.hide_a11y")
  const rowActions = useMemo(
    () =>
      threadRowActions({
        unread,
        muted,
        labels: { mute: muteLabel, markRead: markReadLabel, hide: hideLabel, hideA11y: hideA11yLabel },
      }),
    [unread, muted, muteLabel, markReadLabel, hideLabel, hideA11yLabel],
  )

  const swipe = useSwipeActions({ enabled: !IS_WEB, actionCount: rowActions.length })
  const closeActions = swipe.close

  const onMute = useCallback(() => {
    closeActions()
    setMenuOpen(false)
    onToggleMute({ roomKind, roomId, muted: !muted })
  }, [closeActions, onToggleMute, roomKind, roomId, muted])

  const onMarkRead = useCallback(() => {
    closeActions()
    setMenuOpen(false)
    if (!unread) return
    markRead({ roomKind, roomId })
  }, [closeActions, markRead, unread, roomKind, roomId])

  const onHideRow = useCallback(() => {
    closeActions()
    setMenuOpen(false)
    onHide({ roomKind, roomId, hidden: true })
  }, [closeActions, onHide, roomKind, roomId])

  const actionHandlers = useMemo<Record<ThreadRowActionKey, () => void>>(
    () => ({ mute: onMute, markRead: onMarkRead, hide: onHideRow }),
    [onMute, onMarkRead, onHideRow],
  )

  const a11yActions = useMemo(
    () => rowActions.map((action) => ({ name: action.key, label: action.a11yLabel })),
    [rowActions],
  )
  const onA11yAction = useCallback(
    (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === "markRead") onMarkRead()
      else if (event.nativeEvent.actionName === "mute") onMute()
      else if (event.nativeEvent.actionName === "hide") onHideRow()
    },
    [onMarkRead, onMute, onHideRow],
  )

  const menuItems = useMemo<PopoverMenuItem[]>(
    () =>
      rowActions.map((action) => ({
        key: action.key,
        label: action.label,
        icon: action.icon,
        ...(action.destructive ? { destructive: true } : {}),
        onPress: actionHandlers[action.key],
      })),
    [rowActions, actionHandlers],
  )

  const openMenu = useCallback(() => {
    measure()
    setMenuEverOpened(true)
    setMenuOpen(true)
  }, [measure])

  const stamp = thread.lastMessageAt ? timeAgo(thread.lastMessageAt) : thread.ago

  const rowContent = (
    <Pressable
      onPress={() => {
        if (swipe.open) {
          closeActions()
          return
        }
        if (closeOpenSwipeActions()) return
        onPress(thread)
      }}
      onLongPress={IS_WEB ? openMenu : undefined}
      accessibilityRole="button"
      accessibilityLabel={
        unread
          ? t("row.a11y_unread", { title: rowTitle, count: thread.unread })
          : rowTitle
      }
      accessibilityActions={a11yActions}
      onAccessibilityAction={onA11yAction}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        WEB_ROW_FOCUS_INSET,
        webTransition,
        hovered || menuOpen ? styles.rowHovered : null,
        state.pressed ? styles.rowPressed : null,
      ]}
    >
      {reportFace?.category ? (
        <ReportMark category={reportFace.category} thumbUrl={reportFace.thumbUrl} />
      ) : (
        <ThreadAvatar thread={thread} size={ROW_AVATAR} />
      )}
      <View style={styles.meta}>
        <View style={styles.topRow}>
          <Text variant={unread ? "headline" : "body"} style={styles.title} numberOfLines={1}>
            {rowTitle}
          </Text>
          {isChannel ? (
            <View accessible accessibilityLabel={t("row.a11y_channel")}>
              <Icon icon={iconMap.Megaphone} size="sm" color={th.colors.text2} />
            </View>
          ) : null}
          {muted ? (
            <View accessible accessibilityLabel={t("row.a11y_muted")}>
              <Icon icon={iconMap.BellOff} size="sm" color={th.colors.text2} />
            </View>
          ) : null}
          <View style={styles.spacer} />
          {stamp ? (
            <Text variant={unread && !muted ? "footnoteStrong" : "footnote"} style={[styles.ago, unread && !muted ? styles.agoUnread : null, actionsShown ? styles.yieldToActions : null]}>
              {stamp}
            </Text>
          ) : null}
        </View>
        <View style={styles.lastRow}>
          <Text variant="footnote" style={[styles.last, unread ? styles.lastUnread : null]} numberOfLines={1}>
            {previewText(thread, t)}
          </Text>
          {unread ? (
            <View style={[styles.unread, muted ? styles.unreadMuted : null, actionsShown ? styles.yieldToActions : null]}>
              <Text variant="captionStrong" style={muted ? styles.unreadTextMuted : styles.unreadText}>
                {unreadBadgeLabel(thread.unread)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  )

  return (
    <View {...hoverProps} style={styles.rowWrap}>
      {swipe.active ? (
        <>
          <Animated.View
            pointerEvents={swipe.open ? "auto" : "none"}
            style={[styles.actionsLayer, { width: swipe.width, opacity: swipe.progress }]}
          >
            {rowActions.map((action) => (
              <ThreadRowAction
                key={action.key}
                icon={action.icon}
                label={action.label}
                a11yLabel={action.a11yLabel}
                onPress={actionHandlers[action.key]}
                tone={action.tone}
              />
            ))}
          </Animated.View>
          <Animated.View
            style={[styles.rowShift, { transform: [{ translateX: swipe.translateX }] }]}
            {...swipe.panHandlers}
          >
            {rowContent}
          </Animated.View>
        </>
      ) : (
        rowContent
      )}
      {IS_WEB ? (
        <View style={styles.menuHost}>
          <Pressable
            ref={menuRef}
            onPress={openMenu}
            onFocus={() => setMenuFocused(true)}
            onBlur={() => setMenuFocused(false)}
            accessibilityRole="button"
            accessibilityLabel={t("row.action.more")}
            hitSlop={ROW_MENU_HIT_SLOP}
            {...focusRingProps}
            style={(state) => [
              styles.menuButton,
              hovered || menuOpen ? styles.menuButtonOnHover : null,
              rowMenuButtonShown(state, hovered || menuOpen) ? null : styles.menuButtonConcealed,
              webHover(state) || state.pressed ? styles.menuButtonActive : null,
            ]}
          >
            <Icon icon={iconMap.Ellipsis} size="md" color={th.colors.text2} />
          </Pressable>
        </View>
      ) : null}
      {menuEverOpened ? (
        <PopoverMenu
          visible={menuOpen}
          onClose={() => setMenuOpen(false)}
          anchorRect={anchorRect}
          items={menuItems}
        />
      ) : null}
    </View>
  )
})

const useStyles = makeThemedStyles((t) => ({
  rowWrap: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: t.colors.bg,
  },
  rowShift: {
    backgroundColor: t.colors.bg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: ROW_GAP,
    minHeight: ROW_MIN_HEIGHT,
    paddingVertical: ROW_PADDING_V,
    paddingHorizontal: ROW_GUTTER,
    backgroundColor: t.colors.bg,
  },
  rowHovered: {
    backgroundColor: t.colors.fill,
  },
  rowPressed: {
    backgroundColor: t.colors.fillPressed,
  },
  actionsLayer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    flexDirection: "row",
  },
  swipeAction: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["1"],
    paddingHorizontal: t.space["1"],
  },
  swipeActionMute: {
    backgroundColor: t.colors.text2,
  },
  swipeActionRead: {
    backgroundColor: t.colors.action,
  },
  swipeActionHide: {
    backgroundColor: t.colors.text3,
  },
  swipeActionPressed: {
    opacity: 0.85,
  },
  swipeActionLabel: {
    color: t.colors.surface,
  },
  // Sits over the time and count while the row is hovered, on the row's hover fill, so nothing shifts.
  menuHost: {
    position: "absolute",
    right: ROW_GUTTER - t.space["1"],
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  menuButton: {
    width: ROW_MENU_BUTTON,
    height: ROW_MENU_BUTTON,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  yieldToActions: {
    opacity: 0,
  },
  menuButtonOnHover: {
    backgroundColor: t.colors.fill,
  },
  menuButtonConcealed: {
    opacity: 0,
  },
  menuButtonActive: {
    backgroundColor: t.colors.fillPressed,
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  title: {
    flexShrink: 1,
    minWidth: 0,
    color: t.colors.text,
  },
  spacer: {
    flex: 1,
    minWidth: t.space["2"],
  },
  ago: {
    flexShrink: 0,
    color: t.colors.text2,
  },
  agoUnread: {
    color: t.colors.text,
  },
  lastRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  last: {
    flex: 1,
    minWidth: 0,
    color: t.colors.text2,
  },
  lastUnread: {
    color: t.colors.text,
  },
  unread: {
    flexShrink: 0,
    minWidth: 20,
    height: 20,
    paddingHorizontal: t.space["1"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
    alignItems: "center",
    justifyContent: "center",
  },
  // A muted room still counts, but quietly: the count stays, the coral fill does not.
  unreadMuted: {
    backgroundColor: t.colors.fill,
  },
  unreadText: {
    color: t.colors.onAction,
  },
  unreadTextMuted: {
    color: t.colors.text2,
  },
}))
