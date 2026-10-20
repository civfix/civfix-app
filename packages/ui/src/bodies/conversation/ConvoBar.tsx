import React from "react"
import { View, Pressable, type View as RNView } from "react-native"
import { focusRingProps, useTheme, webCursor, webHover, webTransition, type LayoutMode } from "../../theme"
import { Text, iconMap } from "../../typography"
import { IconButton, ThreadAvatar, PopoverMenu } from "../../primitives"
import type { AnchorRect, PopoverMenuItem } from "../../primitives"
import { useT } from "../../i18n"
import type { ConvoMeta } from "./conversationModel"
import { useConvoHeaderStyles } from "./convoHeaderStyles"
import { BackButton } from "../../shell/ScreenHeader"
import { HEADER_GLYPH_SIZE } from "../../primitives/headerControls"

/** The 32pt mark the header draws (an avatar, a room glyph, or the report's own mark). */
export const CONVO_MARK_SIZE = 32

/**
 * The conversation header: back, the room's mark, its name and one line of context, and a menu. The name
 * and mark are one target that opens the room's info (the profile for a DM), so there is one way in for
 * every kind of room; the context line says what the room is about (who, when, or the report's status)
 * instead of repeating a member count with a chevron.
 */
export function ConvoBar({
  meta,
  mode,
  onBack,
  onMenu,
  menuOpen,
  menuAnchorRef,
  onTitlePress,
  titleOverride,
  context,
  mark,
  photoUrl,
}: {
  meta: ConvoMeta
  mode: LayoutMode
  onBack: () => void
  onMenu?: () => void
  menuOpen?: boolean
  menuAnchorRef?: React.RefObject<RNView | null>
  onTitlePress?: () => void
  /** The entity's own name when the room is about one (a report's title). */
  titleOverride?: string | null
  /** One line under the name: a string in the secondary ink, or a composed line (a report's status line). */
  context?: React.ReactNode
  /** Replaces the room mark (a report's photo or pin). */
  mark?: React.ReactNode
  /** A group's or channel's own photo. */
  photoUrl?: string | null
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
    channel: meta.channel === true,
    peer: meta.peerId
      ? { id: meta.peerId, name: meta.peerName ?? meta.title, avatarUrl: meta.peerAvatarUrl ?? null, avatar: meta.peerAvatar ?? null }
      : null,
  }
  const titlePressLabel =
    meta.kind === "dm"
      ? t("header.open_profile_a11y", { name: title })
      : meta.kind === "group"
        ? t("header.open_group_info_a11y", { name: title })
        : t("header.open_chat_info_a11y", { name: title })
  const contextNode =
    typeof context === "string" ? (
      <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
        {context}
      </Text>
    ) : (
      (context ?? null)
    )
  const identity = (
    <>
      {mark ?? <ThreadAvatar thread={avatarThread} size={CONVO_MARK_SIZE} photoUrl={photoUrl} />}
      <View style={styles.convoTitles}>
        <Text
          variant="headline"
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
    <View style={[styles.convoBar, mode === "expanded" ? styles.convoBarExpanded : null]}>
      <BackButton onPress={onBack} accessibilityLabel={t("header.back")} />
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
        <IconButton
          ref={menuAnchorRef}
          icon={iconMap.Ellipsis}
          glyph={HEADER_GLYPH_SIZE}
          accessibilityLabel={t("header.more_options")}
          expanded={!!menuOpen}
          onPress={onMenu}
        />
      ) : null}
    </View>
  )
}

export interface ConvoMenuSpec {
  /** The info target's label (Group info, Chat info, View profile) and action. */
  info?: { label: string; onPress: () => void }
  muted: boolean
  onToggleMute?: () => void
  /** The entity the room is about (View report, View event). */
  entity?: { label: string; icon: "MapPin" | "Calendar"; onPress: () => void }
  /** The room's destructive action, which opens its confirm (Block, Leave chat). */
  destructive?: { label: string; icon: "Ban" | "LogOut"; onPress: () => void }
}

/** One menu for every room, in one order: info, mute, the entity, then the destructive action last. */
export function ConvoOverflowMenu({
  visible,
  anchorRect,
  onClose,
  spec,
}: {
  visible: boolean
  anchorRect: AnchorRect | null
  onClose: () => void
  spec: ConvoMenuSpec
}) {
  const { t } = useT("conversation")
  const items: PopoverMenuItem[] = []
  if (spec.info) items.push({ key: "info", label: spec.info.label, icon: "Info", onPress: spec.info.onPress })
  if (spec.onToggleMute) {
    items.push({
      key: "mute",
      label: spec.muted ? t("overflow.unmute") : t("overflow.mute"),
      accessibilityLabel: spec.muted ? t("overflow.unmute_label") : t("overflow.mute_label"),
      icon: spec.muted ? "Bell" : "BellOff",
      onPress: spec.onToggleMute,
    })
  }
  if (spec.entity) items.push({ key: "entity", label: spec.entity.label, icon: spec.entity.icon, onPress: spec.entity.onPress })
  if (spec.destructive) {
    items.push({
      key: "destructive",
      label: spec.destructive.label,
      icon: spec.destructive.icon,
      destructive: true,
      onPress: spec.destructive.onPress,
    })
  }
  return <PopoverMenu visible={visible} onClose={onClose} anchorRect={anchorRect} items={items} />
}
