import React from "react"
import { View, Pressable, type ViewInstance } from "react-native"
import { focusRingProps, useTheme, webCursor, webHover, webTransition } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { ThreadAvatar, PopoverMenu, SecondaryButton } from "../../primitives"
import type { AnchorRect, PopoverMenuItem } from "../../primitives"
import { useT } from "../../i18n"
import { DETAIL_ACTION_ICON_SIZE, DETAIL_BACK_ICON_SIZE } from "../../shell/detailHeader"
import type { ConvoMeta } from "./conversationModel"
import { useConvoHeaderStyles } from "./convoHeaderStyles"

export const CONVO_MARK_SIZE = 32

/**
 * The line under the room's name. A composed line carries its plain-text reading, because the title
 * control's label replaces what its children would say.
 */
export type ConvoContext = string | { node: React.ReactNode; label: string }

/**
 * The conversation header: back, the room's mark, its name and one line of context, and a menu. The name
 * and mark are one target that opens the room's info (the profile for a DM), so there is one way in for
 * every kind of room; the context line says what the room is about (who, when, or the report's status).
 */
export function ConvoBar({
  meta,
  onBack,
  onMenu,
  menuOpen,
  menuAnchorRef,
  onTitlePress,
  titleOverride,
  context,
  mark,
}: {
  meta: ConvoMeta
  onBack: () => void
  onMenu?: (() => void) | undefined
  menuOpen?: boolean
  menuAnchorRef?: React.RefObject<ViewInstance | null>
  onTitlePress?: (() => void) | undefined
  titleOverride?: string | null | undefined
  context?: ConvoContext | null
  mark?: React.ReactNode
}) {
  const styles = useConvoHeaderStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  const title = titleOverride?.trim() || meta.title
  const avatarThread = {
    id: meta.roomId,
    kind: meta.kind,
    title: meta.title,
    refId: meta.roomId,
    peer: meta.peerId
      ? {
          id: meta.peerId,
          name: meta.peerName ?? meta.title,
          avatarUrl: meta.peerAvatarUrl ?? null,
          avatar: meta.peerAvatar ?? null,
        }
      : null,
  }
  const contextLabel = typeof context === "string" ? context : (context?.label ?? null)
  const spokenName = contextLabel ? `${title}, ${contextLabel}` : title
  const titlePressLabel =
    meta.kind === "dm"
      ? t("header.open_profile_a11y", { name: spokenName })
      : meta.kind === "group"
        ? t("header.open_group_info_a11y", { name: spokenName })
        : t("header.open_chat_info_a11y", { name: spokenName })
  const contextNode =
    typeof context === "string" ? (
      <Text variant="label" color={th.colors.textMuted} numberOfLines={1} style={styles.convoSub}>
        {context}
      </Text>
    ) : (
      (context?.node ?? null)
    )
  const identity = (
    <>
      {mark ?? <ThreadAvatar thread={avatarThread} size={CONVO_MARK_SIZE} />}
      <View style={styles.convoTitles}>
        <Text
          variant="bodyStrong"
          style={styles.convoTitle}
          numberOfLines={1}
          accessibilityRole={onTitlePress ? undefined : "header"}
        >
          {title}
        </Text>
        {contextNode}
      </View>
    </>
  )
  return (
    <View style={styles.convoBar}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={t("header.back")}
        hitSlop={8}
        {...focusRingProps}
        style={({ pressed }) => [styles.back, pressed ? styles.backPressed : null]}
      >
        <Icon icon={iconMap.ArrowLeft} size={DETAIL_BACK_ICON_SIZE} color={th.colors.text} />
      </Pressable>
      {onTitlePress ? (
        <Pressable
          onPress={onTitlePress}
          accessibilityRole="button"
          accessibilityLabel={titlePressLabel}
          {...focusRingProps}
          style={(state) => [
            styles.identity,
            webTransition,
            webCursor(false),
            webHover(state) || state.pressed ? styles.identityActive : null,
          ]}
        >
          {identity}
        </Pressable>
      ) : (
        <View style={styles.identity}>{identity}</View>
      )}
      {onMenu ? (
        <Pressable
          ref={menuAnchorRef}
          onPress={onMenu}
          accessibilityRole="button"
          accessibilityLabel={t("header.more_options")}
          accessibilityState={{ expanded: !!menuOpen }}
          hitSlop={8}
          {...focusRingProps}
          style={({ pressed }) => [styles.menuBtn, pressed || menuOpen ? styles.backPressed : null]}
        >
          <Icon icon={iconMap.Ellipsis} size={DETAIL_ACTION_ICON_SIZE} color={th.colors.text} />
        </Pressable>
      ) : null}
    </View>
  )
}

export function ConvoOverflowMenu({
  visible,
  isReport,
  muted,
  anchorRect,
  onClose,
  onViewReport,
  onToggleMute,
  onLeaveChat,
  onOpenProfile,
  onBlock,
}: {
  visible: boolean
  isReport: boolean
  muted: boolean
  anchorRect: AnchorRect | null
  onClose: () => void
  onViewReport?: () => void
  onToggleMute: () => void
  onLeaveChat: () => void
  onOpenProfile: () => void
  onBlock: () => void
}) {
  const { t } = useT("conversation")
  const items: PopoverMenuItem[] = isReport
    ? [
        ...(onViewReport
          ? [
              {
                key: "view-report",
                label: t("overflow.view_report"),
                accessibilityLabel: t("overflow.view_report_label"),
                icon: "MapPin" as const,
                onPress: onViewReport,
              },
            ]
          : []),
        {
          key: "mute",
          label: muted ? t("overflow.unmute") : t("overflow.mute"),
          accessibilityLabel: muted ? t("overflow.unmute_label") : t("overflow.mute_label"),
          icon: muted ? ("Bell" as const) : ("BellOff" as const),
          onPress: onToggleMute,
        },
        {
          key: "leave",
          label: t("overflow.leave"),
          accessibilityLabel: t("overflow.leave_label"),
          icon: "LogOut" as const,
          destructive: true,
          onPress: onLeaveChat,
        },
      ]
    : [
        {
          key: "profile",
          label: t("overflow.open_profile"),
          accessibilityLabel: t("overflow.open_profile_label"),
          icon: "User" as const,
          onPress: onOpenProfile,
        },
        {
          key: "block",
          label: t("overflow.block"),
          accessibilityLabel: t("overflow.block_label"),
          icon: "Ban" as const,
          destructive: true,
          onPress: onBlock,
        },
      ]
  return <PopoverMenu visible={visible} onClose={onClose} anchorRect={anchorRect} items={items} />
}

export function BlockConfirmCard({
  name,
  isDm,
  pending,
  onCancel,
  onConfirm,
}: {
  name: string
  isDm: boolean
  pending: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const styles = useConvoHeaderStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  return (
    <View style={styles.confirm}>
      <Text variant="label" color={th.colors.text} style={styles.confirmText}>
        {isDm ? t("block_confirm.prompt_dm", { name }) : t("block_confirm.prompt_group", { name })}
      </Text>
      <View style={styles.confirmRow}>
        <SecondaryButton size="sm" label={t("block_confirm.cancel")} onPress={onCancel} />
        <Pressable
          onPress={onConfirm}
          disabled={pending}
          accessibilityRole="button"
          accessibilityLabel={t("block_confirm.block")}
          accessibilityState={{ disabled: pending, busy: pending }}
          {...focusRingProps}
          style={({ pressed }) => [styles.confirmBlock, pressed || pending ? styles.pressed : null]}
        >
          <Text variant="label" color={th.colors.onDanger} style={styles.confirmBlockText}>
            {t("block_confirm.block")}
          </Text>
        </Pressable>
      </View>
    </View>
  )
}
