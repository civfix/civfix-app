import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { View, Pressable, StyleSheet, Platform, Animated } from "react-native"
import type { PressableStateCallbackType, ViewStyle } from "react-native"
import type { ChatItem } from "../../helpers"
import type {
  ChatMessageDTO,
  MediaDTO,
  ReportDTO,
  UserMentionDTO,
  ReactionEmoji,
} from "@civfix/contract"
import {
  domProps,
  useTheme,
  focusRingProps,
  pointerEventStyles,
  webBreakAnywhere,
  webNoSelect,
} from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import {
  Avatar,
  ReactionChips,
  ReplyQuote,
  replyQuoteA11yLabel,
  useDoubleTap,
  useSwipeReply,
  useToast,
  PollBubble,
  VerifiedBadge,
} from "../../primitives"
import { withTextOffsets } from "../../primitives/listKeys"
import { useClipboard, useOpenExternal, useOpenInternalHref } from "../../capabilities"
import { useCachedEmbedNames } from "../../data"
import { announce } from "../../announce"
import { useT } from "../../i18n"
import { reportKindLabelKey } from "../../report/categoryLabel"
import { buildMessageActions, isBlockableAuthor } from "../messageActions"
import {
  appLinkOrigins,
  mentionLookup,
  tokenizeChatBody,
  trimAroundEmbeds,
  type ChatBodyToken,
  type ChatLinkTarget,
} from "./chatLinks"
import { planChatEmbeds, type CivfixLinkRef } from "./civfixLinks"
import { bubbleLeadLine, bubbleReading } from "./bubbleReading"
import { useBubbleReadingCopy } from "./useBubbleReadingCopy"
import { ChatLinkEmbeds } from "./ChatLinkEmbeds"
import { BUBBLE_LONG_PRESS_MS, FLASH_DURATION_MS } from "./conversationModel"
import { BubbleAttachments } from "./BubbleAttachments"
import { BubbleMenus } from "./BubbleMenus"
import { useBubbleContextMenu } from "./useBubbleContextMenu"
import { RUN_AVATAR_SIZE, useBubbleStyles } from "./bubbleStyles"

const FLASH_IN_MS = 200

const NO_ATTACHMENTS: readonly MediaDTO[] = []
const NO_EMBED_REFS: readonly CivfixLinkRef[] = []

function webFocused(state: PressableStateCallbackType): boolean {
  if (Platform.OS !== "web") return false
  return (state as PressableStateCallbackType & { focused?: boolean }).focused === true
}

function actionBtnReveal(shown: boolean): ViewStyle {
  return { opacity: shown ? 1 : 0, pointerEvents: shown ? "auto" : "none" }
}

interface RenderChatBodyInput {
  body: string
  mentions: UserMentionDTO[] | undefined
  cityHandle?: string | null
  tintStyle: object
  linkOrigins: readonly string[]
  onOpenPerson: (target: { id: string; handle?: string | null }) => void
  onOpenLink: (target: ChatLinkTarget) => void
  embedded?: ReadonlySet<string>
}

function chatBodyTokens({
  body,
  mentions,
  cityHandle,
  linkOrigins,
}: Pick<RenderChatBodyInput, "body" | "mentions" | "cityHandle" | "linkOrigins">): ChatBodyToken[] {
  return tokenizeChatBody(body, {
    mentions: mentionLookup(mentions, cityHandle),
    origins: linkOrigins,
  })
}

function renderChatTokens(
  tokens: readonly ChatBodyToken[],
  { body, tintStyle, onOpenPerson, onOpenLink, embedded }: RenderChatBodyInput,
): React.ReactNode {
  if (tokens.length === 1 && tokens[0]?.kind === "text") return body
  const shown = embedded && embedded.size > 0 ? trimAroundEmbeds(tokens, embedded) : tokens
  return withTextOffsets(shown).map((token) => {
    if (token.kind === "text") return token.text
    if (token.kind === "mention") {
      const userId = token.userId
      // An @name that resolves to nobody is plain text: underlining it would promise a profile.
      if (userId === null) return token.text
      return (
        <Text
          key={token.offset}
          style={tintStyle}
          accessibilityRole="link"
          onPress={() => onOpenPerson({ id: userId, handle: token.handle })}
        >
          {token.text}
        </Text>
      )
    }
    const target = token.target
    return (
      <Text
        key={token.offset}
        style={tintStyle}
        accessibilityRole="link"
        onPress={() => onOpenLink(target)}
      >
        {token.text}
      </Text>
    )
  })
}

type FlashShape = "bubble" | "rounded" | "card"

function FlashOverlay({ mine, shape = "bubble" }: { mine: boolean; shape?: FlashShape }) {
  const styles = useBubbleStyles()
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const useNative = Platform.OS !== "web"
    const anim = Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: FLASH_IN_MS, useNativeDriver: useNative }),
      Animated.timing(v, {
        toValue: 0,
        duration: FLASH_DURATION_MS - FLASH_IN_MS,
        useNativeDriver: useNative,
      }),
    ])
    anim.start()
    return () => anim.stop()
  }, [v])
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        shape === "rounded"
          ? styles.flashOverlayRounded
          : shape === "card"
            ? styles.flashOverlayCard
            : styles.flashOverlayBubble,
        mine ? styles.flashOverlayMine : styles.flashOverlayTheirs,
        { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, mine ? 0.35 : 0.16] }) },
        pointerEventStyles.none,
      ]}
    />
  )
}

function SendStatusLine({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const styles = useBubbleStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  if (failed) {
    return (
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel={t("bubble.retry_sending")}
        hitSlop={6}
        {...focusRingProps}
        style={styles.statusLine}
      >
        <Icon icon={iconMap.RefreshCw} size={16} color={th.colors.dangerInk} />
        <Text style={[styles.timeText, styles.failedText]}>{t("bubble.failed_retry")}</Text>
      </Pressable>
    )
  }
  return (
    <View style={styles.statusLine}>
      <Icon icon={iconMap.Clock} size={16} color={th.colors.textSubtle} />
      <Text style={styles.timeText}>{t("bubble.sending")}</Text>
    </View>
  )
}

export interface BubbleProps {
  item: ChatItem
  showName: boolean
  groupStart: boolean
  groupEnd: boolean
  /** The message's day and time, said with who sent it. */
  when: string
  isGroup: boolean
  canEdit: boolean
  canDelete: boolean
  canPin?: boolean
  canDeleteOthers?: boolean
  canModeratePoll?: boolean
  canReact: boolean
  canReply: boolean
  canVote: boolean
  onRetry: (clientId: string) => void
  onEdit: (message: ChatMessageDTO) => void
  onReply: (message: ChatMessageDTO) => void
  onDelete: (messageId: string) => void
  onSetPinned?: (messageId: string, pinned: boolean) => void
  onVotePoll?: ((messageId: string, optionIdxs: number[]) => void) | undefined
  onStopPoll?: ((messageId: string) => void) | undefined
  onReport: (messageId: string) => void
  onReportPhoto?: (mediaId: string) => void
  onBlock?: (author: { id: string; name?: string | null }) => void
  onToggleReaction: (messageId: string, emoji: ReactionEmoji) => void
  onOpenPerson: (target: {
    id: string
    handle?: string | null | undefined
    deleted?: boolean | undefined
  }) => void
  flash?: boolean
  onJumpToMessage?: ((messageId: string) => void) | undefined
  jumpLoading?: boolean
  pinnedOnlyView?: boolean
  onJumpFromPinned?: (messageId: string) => void
  /** The message the composer is editing: it is ringed, so "Editing · …" has a visible target. */
  editing?: boolean
}

function bubblePropsEqual(prev: BubbleProps, next: BubbleProps): boolean {
  const a = prev.item
  const b = next.item
  if (
    a !== b &&
    (a.message !== b.message ||
      a.mine !== b.mine ||
      a.pending !== b.pending ||
      a.failed !== b.failed)
  ) {
    return false
  }
  const keys = Object.keys(next) as (keyof BubbleProps)[]
  if (keys.length !== Object.keys(prev).length) return false
  for (const key of keys) {
    if (key === "item") continue
    if (!Object.is(prev[key], next[key])) return false
  }
  return true
}

function SenderName({
  from,
  onOpenPerson,
}: {
  from: NonNullable<ChatMessageDTO["from"]>
  onOpenPerson: BubbleProps["onOpenPerson"]
}) {
  const styles = useBubbleStyles()
  const name = (
    <Text
      variant="caption"
      style={[styles.who, from.official ? styles.whoBadged : null]}
      numberOfLines={1}
      onPress={from.deleted ? undefined : () => onOpenPerson(from)}
      accessibilityRole={from.deleted ? undefined : "button"}
      {...(from.deleted ? null : focusRingProps)}
    >
      {from.name}
    </Text>
  )
  if (!from.official) return name
  return (
    <View style={styles.whoRow}>
      {name}
      <VerifiedBadge size="sm" />
    </View>
  )
}

// Every message of a run keeps the avatar slot, so the run lines up under the one face.
function RunAvatarFrame({
  from,
  showAvatar,
  children,
}: {
  from: ChatMessageDTO["from"]
  showAvatar: boolean
  children: React.ReactNode
}) {
  const styles = useBubbleStyles()
  return (
    <View style={styles.withAvatar}>
      <View style={styles.avatarSlot}>
        {showAvatar && from ? (
          <Avatar
            name={from.name}
            seed={from.id}
            photoUrl={from.avatarUrl ?? null}
            gradient={from.avatar ?? null}
            size={RUN_AVATAR_SIZE}
            decorative
          />
        ) : null}
      </View>
      <View style={styles.withAvatarBody}>{children}</View>
    </View>
  )
}

function TombstonePill() {
  const styles = useBubbleStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  return (
    <View style={styles.mutedPill}>
      <Icon icon={iconMap.Ban} size={16} color={th.colors.textSubtle} />
      <Text style={styles.mutedPillText}>{t("bubble.removed")}</Text>
    </View>
  )
}

function ProcessingPill() {
  const styles = useBubbleStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  return (
    <View style={styles.mutedPill}>
      <Icon icon={iconMap.Image} size={16} color={th.colors.textSubtle} />
      <Text style={styles.mutedPillText}>{t("bubble.attachment_processing")}</Text>
    </View>
  )
}

function BubbleHoverActions({
  reactable,
  menuShown,
  hovered,
  onHoverChange,
  onOpen,
}: {
  reactable: boolean
  menuShown: boolean
  hovered: boolean
  onHoverChange: (hovered: boolean) => void
  onOpen: () => void
}) {
  const styles = useBubbleStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  return (
    <>
      {reactable ? (
        <Pressable
          onPress={onOpen}
          onHoverIn={() => onHoverChange(true)}
          onHoverOut={() => onHoverChange(false)}
          accessibilityRole="button"
          accessibilityLabel={t("context_menu.reactions")}
          hitSlop={6}
          {...focusRingProps}
          style={(state) => [
            styles.hoverActionBtn,
            actionBtnReveal(hovered || webFocused(state)),
            state.pressed ? styles.pressed : null,
          ]}
        >
          <Icon icon={iconMap.SmilePlus} size={16} color={th.colors.textSubtle} />
        </Pressable>
      ) : null}
      <Pressable
        onPress={onOpen}
        onHoverIn={() => onHoverChange(true)}
        onHoverOut={() => onHoverChange(false)}
        accessibilityRole="button"
        accessibilityLabel={t("bubble.message_actions")}
        accessibilityState={{ expanded: menuShown }}
        hitSlop={6}
        {...focusRingProps}
        style={(state) => [
          styles.hoverActionBtn,
          actionBtnReveal(hovered || webFocused(state)),
          state.pressed ? styles.pressed : null,
        ]}
      >
        <Icon icon={iconMap.Ellipsis} size={16} color={th.colors.textSubtle} />
      </Pressable>
    </>
  )
}

export const Bubble = React.memo(function Bubble({
  item,
  showName,
  groupStart,
  groupEnd,
  when,
  isGroup,
  canEdit,
  canDelete,
  canPin = false,
  canDeleteOthers = false,
  canModeratePoll = false,
  canReact,
  canReply,
  canVote,
  onRetry,
  onEdit,
  onReply,
  onDelete,
  onSetPinned,
  onVotePoll,
  onStopPoll,
  onReport,
  onReportPhoto,
  onBlock,
  onToggleReaction,
  onOpenPerson,
  flash = false,
  onJumpToMessage,
  jumpLoading = false,
  pinnedOnlyView = false,
  onJumpFromPinned,
  editing = false,
}: BubbleProps) {
  const styles = useBubbleStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  const { t: td } = useT("discussion")
  const readingCopy = useBubbleReadingCopy()
  const { message, mine, pending, failed } = item
  const body = message.body ?? ""
  const speaker = mine ? t("bubble.you") : (message.from?.name ?? t("bubble.reply_unknown_author"))
  const edited = Boolean(message.editedAt)
  useEffect(() => {
    if (failed) announce(t("bubble.announce_failed"))
  }, [failed, t])
  const wrapGap = groupStart ? styles.bubbleWrapGroupStart : null
  const isWeb = Platform.OS === "web"
  const [hovered, setHovered] = useState(false)
  const menu = useBubbleContextMenu()
  const { anchorRef: menuAnchorRef, open: openContextMenu } = menu
  const clipboard = useClipboard()
  const openExternal = useOpenExternal()
  const openInternalHref = useOpenInternalHref()
  const toast = useToast()
  const linkOrigins = appLinkOrigins()
  const onOpenLink = useCallback(
    (target: ChatLinkTarget) => {
      if (target.kind === "internal" && openInternalHref?.open(target.path) === true) return
      if (!openExternal) {
        toast.show(t("bubble.link_failed"), { variant: "error" })
        return
      }
      void openExternal.open(target.url).catch(() => {
        toast.show(t("bubble.link_failed"), { variant: "error" })
      })
    },
    [openInternalHref, openExternal, toast, t],
  )
  const onOpenEmbed = useCallback(
    (ref: CivfixLinkRef) => onOpenLink({ kind: "internal", path: ref.path, url: ref.url }),
    [onOpenLink],
  )
  const bodyTokens = useMemo(
    () =>
      chatBodyTokens({
        body,
        mentions: message.mentions,
        cityHandle: message.cityMention?.handle ?? null,
        linkOrigins,
      }),
    [body, message.mentions, message.cityMention?.handle, linkOrigins],
  )
  const embedPlan = useMemo(() => planChatEmbeds(bodyTokens), [bodyTokens])
  const reportKindLabel = useCallback(
    (report: ReportDTO) => t(reportKindLabelKey(report.category, report.type)),
    [t],
  )
  const embedNames = useCachedEmbedNames(isWeb ? NO_EMBED_REFS : embedPlan.refs, reportKindLabel)
  const bare = embedPlan.linkOnly && !message.replyTo
  const openEdit = useCallback(() => {
    if (canEdit && message.id) onEdit(message)
  }, [canEdit, message, onEdit])
  const reactable = canReact && !pending && !failed
  const removed = message.deletedAt != null
  const { onPress: onBubblePress } = useDoubleTap({
    onDoubleTap: reactable && message.id ? () => onToggleReaction(message.id, "like") : undefined,
  })

  const quotedId = message.replyTo?.id
  const onQuotePress = quotedId && onJumpToMessage ? () => onJumpToMessage(quotedId) : undefined

  const swipe = useSwipeReply({
    enabled:
      canReply &&
      !pending &&
      !failed &&
      !removed &&
      message.kind !== "system" &&
      Boolean(message.id),
    onTrigger: () => onReply(message),
  })

  const from = message.from
  const withAvatar = isGroup && !mine && !pinnedOnlyView && message.kind !== "system"

  if (removed && !(mine && (pending || failed))) {
    const tombstone = <TombstonePill />
    return (
      <View
        style={[styles.bubbleWrap, mine ? styles.bubbleWrapMine : styles.bubbleWrapTheirs, wrapGap]}
      >
        {withAvatar ? (
          <RunAvatarFrame from={from} showAvatar={groupEnd}>
            {tombstone}
          </RunAvatarFrame>
        ) : (
          tombstone
        )}
        {flash ? <FlashOverlay mine={false} shape="rounded" /> : null}
      </View>
    )
  }

  const poll = message.kind === "poll" ? (message.poll ?? null) : null
  const isPoll = poll != null
  const descriptors = buildMessageActions({
    mine,
    isSystem: message.kind === "system",
    isGroupRoom: isGroup,
    pendingOrFailed: pending || failed,
    deleted: removed,
    hasMessageId: Boolean(message.id),
    hasBody: body.length > 0,
    hasClipboard: Boolean(clipboard),
    canEdit,
    canDelete,
    canPin: canPin && Boolean(onSetPinned),
    isPinned: Boolean(message.pinnedAt),
    canDeleteOthers,
    authorBlockable: isBlockableAuthor(from),
    canReply,
    pinnedOnlyView,
    isPoll,
    pollClosed: Boolean(poll?.closed),
    hasVoted: Boolean(poll && poll.myVote.length > 0) && canVote && Boolean(onVotePoll),
    canModeratePoll: canModeratePoll && Boolean(onStopPoll),
  })
  const menuAvailable = descriptors.length > 0 || reactable
  const reactions = message.reactions ?? []
  const rowKey = message.clientId ?? message.id
  const tinted = mine && !bare
  const tintStyle = tinted ? styles.mentionTokenMine : styles.mentionToken
  const bubbleChrome = bare ? styles.bubbleBare : mine ? styles.bubbleMine : styles.bubbleTheirs
  const rowFit = bare ? null : mine ? styles.bubbleRowFitMine : styles.bubbleRowFit
  const bubbleFit = bare ? null : styles.bubbleInRow
  const embeddedUrls = new Set(embedPlan.refs.map((ref) => ref.url))
  const bodyContent = renderChatTokens(bodyTokens, {
    body,
    mentions: message.mentions,
    tintStyle,
    linkOrigins,
    onOpenPerson,
    onOpenLink,
    embedded: embeddedUrls,
  })
  const showBodyText = !embedPlan.linkOnly
  const atts = message.attachments ?? NO_ATTACHMENTS
  const hasBody = body.length > 0
  const emptyRow =
    !hasBody &&
    !isPoll &&
    atts.length === 0 &&
    embedPlan.refs.length === 0 &&
    message.kind !== "system"
  const toggleReaction = (emoji: ReactionEmoji) => onToggleReaction(message.id, emoji)

  const inFlight = mine && (pending || failed)
  const bubbleTint =
    failed && !bare ? styles.bubbleFailed : editing && !bare ? styles.bubbleEditing : null
  const retrySend = () => {
    if (message.clientId) onRetry(message.clientId)
  }
  const nativeReading = isWeb
    ? null
    : bubbleReading(
        {
          speaker,
          when,
          replyQuote: message.replyTo ? replyQuoteA11yLabel(message.replyTo, t) : null,
          tokens: bodyTokens,
          embeds: embedPlan.refs.map((ref, i) => ({
            url: ref.url,
            kind: ref.kind,
            name: embedNames[i] ?? null,
          })),
          poll,
          pollVotable: canVote && Boolean(onVotePoll),
          attachmentCount: atts.length,
          reactions,
        },
        readingCopy,
      )

  const bubbleInner = (
    <>
      {message.replyTo ? (
        <ReplyQuote
          replyTo={message.replyTo}
          mine={mine}
          onPress={onQuotePress}
          loading={jumpLoading}
        />
      ) : null}
      {isPoll && poll ? (
        <PollBubble
          poll={poll}
          mine={mine}
          disabled={!onVotePoll || !canVote}
          onVote={(idxs) => {
            if (message.id) onVotePoll?.(message.id, idxs)
          }}
        />
      ) : showBodyText ? (
        <Text
          variant="body"
          style={[
            styles.bubbleBody,
            webBreakAnywhere,
            mine ? styles.bubbleBodyMine : styles.bubbleBodyTheirs,
          ]}
        >
          {bodyContent}
        </Text>
      ) : null}
      {!isPoll && embedPlan.refs.length > 0 ? (
        <ChatLinkEmbeds
          rowKey={rowKey}
          refs={embedPlan.refs}
          linkOnly={embedPlan.linkOnly}
          linkStyle={tintStyle}
          onOpen={onOpenEmbed}
        />
      ) : null}
      <ReactionChips
        reactions={reactions}
        onToggle={toggleReaction}
        mine={tinted}
        disabled={!reactable}
      />
    </>
  )
  const bubbleClone = !menu.everOpened ? null : hasBody ? (
    <View style={[styles.bubble, bubbleChrome, bubbleTint]}>{bubbleInner}</View>
  ) : (
    <BubbleAttachments attachments={atts} mine={mine} />
  )
  const webContextMenuProps =
    isWeb && menuAvailable
      ? domProps({
          onContextMenu: (e: { preventDefault?: () => void }) => {
            e.preventDefault?.()
            openContextMenu()
          },
        })
      : null

  const rowContent = (
    <>
      {showName && message.from ? (
        <SenderName from={message.from} onOpenPerson={onOpenPerson} />
      ) : null}
      {isWeb ? (
        // Times show only at breaks in the transcript; a screen reader still hears who and when for each
        // message. Unselectable, so a copied transcript carries no hidden lines.
        <Text style={[styles.srOnly, webNoSelect]}>
          {bubbleLeadLine(
            { speaker, when, nameShown: showName && Boolean(message.from) },
            readingCopy,
          )}
        </Text>
      ) : null}
      {message.forwardedToCity ? (
        <View style={styles.forwardPill}>
          <Icon icon={iconMap.Mail} size={16} color={th.colors.textMuted} />
          <Text variant="caption" style={styles.forwardPillText} numberOfLines={1}>
            {message.cityMention?.name
              ? td("forwarded.named", { name: message.cityMention.name })
              : td("forwarded.generic")}
          </Text>
        </View>
      ) : null}
      <View style={[styles.bubbleRow, rowFit]}>
        {emptyRow ? (
          <ProcessingPill />
        ) : !hasBody ? null : isWeb ? (
          <View ref={menuAnchorRef} style={[styles.bubble, bubbleFit, bubbleChrome, bubbleTint]}>
            {bubbleInner}
            {flash ? <FlashOverlay mine={tinted} shape={bare ? "card" : "bubble"} /> : null}
          </View>
        ) : (
          <Pressable
            ref={menuAnchorRef}
            onPress={onBubblePress}
            onLongPress={menuAvailable ? openContextMenu : undefined}
            delayLongPress={BUBBLE_LONG_PRESS_MS}
            accessibilityLabel={nativeReading ?? undefined}
            accessibilityActions={
              menuAvailable
                ? [{ name: "longpress", label: t("bubble.message_actions") }]
                : undefined
            }
            onAccessibilityAction={
              menuAvailable
                ? (e) => {
                    if (e.nativeEvent.actionName === "longpress") openContextMenu()
                  }
                : undefined
            }
            {...focusRingProps}
            style={[styles.bubble, bubbleFit, bubbleChrome, bubbleTint]}
          >
            {bubbleInner}
            {flash ? <FlashOverlay mine={tinted} shape={bare ? "card" : "bubble"} /> : null}
          </Pressable>
        )}
        {isWeb && menuAvailable ? (
          <View
            style={[
              styles.hoverActions,
              mine ? styles.hoverActionsMine : styles.hoverActionsTheirs,
            ]}
          >
            <BubbleHoverActions
              reactable={reactable}
              menuShown={menu.mode !== "closed"}
              hovered={hovered}
              onHoverChange={setHovered}
              onOpen={openContextMenu}
            />
          </View>
        ) : null}
      </View>

      <BubbleAttachments
        attachments={atts}
        mine={mine}
        onReportPhoto={onReportPhoto}
        onLongPress={!isWeb && menuAvailable ? openContextMenu : undefined}
        leadLabel={
          !isWeb && !hasBody ? t("attachment.view_from", { name: speaker, time: when }) : undefined
        }
      />
      {inFlight ? <SendStatusLine failed={failed} onRetry={retrySend} /> : null}
      {!hasBody ? (
        <ReactionChips
          reactions={reactions}
          onToggle={toggleReaction}
          mine={false}
          disabled={!reactable}
        />
      ) : null}
      {flash && !hasBody ? <FlashOverlay mine={false} shape="rounded" /> : null}

      {menuAvailable && menu.everOpened ? (
        <BubbleMenus
          menu={menu}
          descriptors={descriptors}
          message={message}
          when={when}
          mine={mine}
          bubbleClone={bubbleClone}
          reactions={reactions}
          showReactions={reactable}
          onReact={toggleReaction}
          onReply={onReply}
          onEdit={openEdit}
          onDelete={onDelete}
          onSetPinned={onSetPinned}
          onJumpFromPinned={onJumpFromPinned}
          onVotePoll={onVotePoll}
          onStopPoll={onStopPoll}
          onReport={onReport}
          onBlock={onBlock}
        />
      ) : null}
      {(pinnedOnlyView || edited) && !inFlight ? (
        <View style={styles.metaLine}>
          {pinnedOnlyView ? <Text style={styles.timeText}>{when}</Text> : null}
          {edited ? <Text style={styles.editedText}>{t("bubble.edited")}</Text> : null}
        </View>
      ) : null}
    </>
  )

  const swipeBody = swipe.active ? (
    <>
      <Animated.View
        style={[styles.swipeReplyHint, { opacity: swipe.progress }, pointerEventStyles.none]}
      >
        <Icon icon={iconMap.CornerUpLeft} size={16} color={th.colors.textSubtle} />
      </Animated.View>
      <Animated.View
        style={[
          styles.swipeShift,
          mine ? styles.swipeShiftMine : styles.swipeShiftTheirs,
          { transform: [{ translateX: swipe.translateX }] },
        ]}
      >
        {rowContent}
      </Animated.View>
    </>
  ) : (
    rowContent
  )
  return (
    <View
      ref={hasBody ? undefined : menuAnchorRef}
      style={[styles.bubbleWrap, mine ? styles.bubbleWrapMine : styles.bubbleWrapTheirs, wrapGap]}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      {...webContextMenuProps}
      {...(swipe.active ? swipe.panHandlers : null)}
    >
      {withAvatar ? (
        <RunAvatarFrame from={from} showAvatar={groupEnd}>
          {swipeBody}
        </RunAvatarFrame>
      ) : (
        swipeBody
      )}
    </View>
  )
}, bubblePropsEqual)

export const DaySeparator = React.memo(function DaySeparator({ label }: { label: string }) {
  const styles = useBubbleStyles()
  return (
    <View style={styles.sepRow}>
      <Text variant="caption" style={styles.sepText}>
        {label}
      </Text>
    </View>
  )
})
