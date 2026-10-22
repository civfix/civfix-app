import React, { useCallback, useMemo, useState } from "react"
import { Platform, Pressable, View, type StyleProp, type View as NativeView, type ViewStyle } from "react-native"
import type { PostCounts, PostViewer } from "@civfix/contract"
import { Heart, MessageCircle, Repeat2, Share2 } from "lucide-react-native/icons"
import {
  EASE_STANDARD_CSS,
  FOCUS_RING_OFFSET,
  FOCUS_RING_WIDTH,
  makeThemedStyles,
  useTheme,
  focusRingProps,
  motion,
  webCursor,
  webHover,
  webNoSelect,
  webTransition,
  type Theme,
} from "../theme"
import { Text } from "../typography"
import type { IconName } from "../typography"
import { useLocale, useT } from "../i18n"
import { useLikePost, useRepost } from "../data/hooks/posts"
import { useAuthState, useRequireAuth } from "../data"
import { useSharePost } from "../share/SharePostContext"
import { PopoverMenu, usePopoverAnchor, type AnchorRect, type PopoverMenuItem } from "./PopoverMenu"
import {
  buildPostActionMenuModel,
  buildPostActionModel,
  postActionCountGap,
  postActionGlyphInset,
  postActionHaloInset,
  postActionLayout,
  postDetailPath,
  type PostActionKey,
  type PostActionLayout,
  type PostActionModel,
  type PostActionVariant,
} from "./postActionModel"

export interface PostActionBarProps {
  postId: string
  counts: PostCounts
  viewer: PostViewer
  authorId?: string | null
  title?: string
  onComment?: () => void
  onQuote?: () => void
  /** Where a signed-out viewer returns after the sign-in a Like or Repost asks for. */
  nextPath?: string
  variant?: PostActionVariant
  style?: StyleProp<ViewStyle>
}

const REPOST_MENU_ICONS: Record<"repost" | "quote", IconName> = {
  repost: "Repeat2",
  quote: "MessageCircle",
}

const ACTION_GLYPH_STROKE = 2

const ACTION_LABEL_KEYS: Record<PostActionKey, string> = {
  like: "post_actions.like",
  repost: "post_actions.repost",
  comment: "post_actions.comment",
  save: "post_actions.save",
  share: "post_actions.share",
}

const TIMELINE_LAYOUT = postActionLayout("timeline")
const REPLY_LAYOUT = postActionLayout("reply")

function layoutFor(variant: PostActionVariant): PostActionLayout {
  return variant === "reply" ? REPLY_LAYOUT : TIMELINE_LAYOUT
}

const HALO_TRANSITION: ViewStyle =
  Platform.OS === "web"
    ? ({
        transitionProperty: "background-color",
        transitionDuration: `${motion.dur.d1}ms`,
        transitionTimingFunction: EASE_STANDARD_CSS,
      } as ViewStyle)
    : {}

const RING_FOOTPRINT = FOCUS_RING_WIDTH + FOCUS_RING_OFFSET
const WEB_ACTION_FOCUS_INSET: ViewStyle =
  Platform.OS === "web" ? ({ outlineOffset: -RING_FOOTPRINT } as unknown as ViewStyle) : {}

interface ActionBoxStyles {
  pad: ViewStyle
  halo: ViewStyle
}

function buildBoxStyles(layout: PostActionLayout): ActionBoxStyles {
  return {
    pad: {
      paddingLeft: postActionGlyphInset(layout),
      gap: postActionCountGap(layout),
    },
    halo: {
      position: "absolute",
      left: postActionHaloInset(layout),
      top: "50%",
      marginTop: -layout.haloSize / 2,
      width: layout.haloSize,
      height: layout.haloSize,
      borderRadius: layout.haloSize / 2,
    },
  }
}

const BOX_STYLES = new Map<PostActionLayout, ActionBoxStyles>([
  [TIMELINE_LAYOUT, buildBoxStyles(TIMELINE_LAYOUT)],
  [REPLY_LAYOUT, buildBoxStyles(REPLY_LAYOUT)],
])

function actionColor(action: PostActionModel, t: Theme): string {
  if (!action.active) return t.colors.text2
  if (action.key === "like") return t.colors.action
  if (action.key === "repost") return t.colors.success
  if (action.key === "save") return t.colors.info
  return t.colors.text
}

function ActionGlyph({ action, color, size }: { action: PostActionModel; color: string; size: number }) {
  const common = { size, color, strokeWidth: ACTION_GLYPH_STROKE }
  switch (action.key) {
    case "like":
      return <Heart {...common} fill={action.active ? color : "none"} />
    case "repost":
      return <Repeat2 {...common} />
    case "comment":
      return <MessageCircle {...common} />
    case "share":
      return <Share2 {...common} />
    case "save":
      return null
  }
}

const PostActionButton = React.memo(function PostActionButton({
  action,
  label,
  disabled,
  buttonRef,
  layout,
}: {
  action: PostActionModel
  label: string
  disabled: boolean
  buttonRef?: React.Ref<NativeView>
  layout: PostActionLayout
}) {
  const styles = useStyles()
  const t = useTheme()
  const color = actionColor(action, t)
  const box = BOX_STYLES.get(layout) ?? buildBoxStyles(layout)
  const unavailable = disabled || !action.onPress
  // Repost has no filled form, so a repost you made sits on the fill halo (the selected-tab treatment) at the
  // one stroke weight, where a Like you made fills its glyph.
  const outlineOnly = action.key === "repost"
  const onPress = useCallback(() => {
    if (!unavailable) action.onPress?.()
  }, [action, unavailable])

  return (
    <Pressable
      ref={buttonRef}
      onPress={onPress}
      disabled={unavailable}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={action.countLabel != null ? { text: action.countLabel } : undefined}
      accessibilityState={{ selected: action.active, disabled: unavailable }}
      {...focusRingProps}
      style={[
        styles.action,
        box.pad,
        layout.target,
        webTransition,
        WEB_ACTION_FOCUS_INSET,
        webCursor(unavailable),
      ]}
    >
      {(state) => (
        <>
          <View
            style={[
              box.halo,
              HALO_TRANSITION,
              state.pressed
                ? styles.haloPressed
                : webHover(state)
                  ? styles.haloHovered
                  : outlineOnly && action.active
                    ? styles.haloActive
                    : null,
            ]}
          />
          {/* Positioned so it paints above the absolutely placed halo, which web stacks over in-flow content. */}
          <View style={styles.glyph}>
            <ActionGlyph action={action} color={unavailable ? t.colors.text3 : color} size={layout.glyphSize} />
          </View>
          {layout.showCounts && action.countLabel != null ? (
            <Text variant="footnote" numeric color={color} numberOfLines={1} style={[styles.count, styles.glyph, webNoSelect]}>
              {action.countLabel}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  )
})

/**
 * The one action row for a post: Reply, Repost and Like with their counts, Share at the end; a reply keeps
 * only Reply and Like. Pressing changes the glyph and the count in place, with no pop or spin.
 */
export function PostActionBar({
  postId,
  counts,
  viewer,
  authorId,
  title,
  onComment,
  onQuote,
  nextPath,
  variant = "timeline",
  style,
}: PostActionBarProps) {
  const styles = useStyles()
  const { t } = useT("common")
  const { locale } = useLocale()
  const layout = layoutFor(variant)
  const shareTitle = title ?? t("post_actions.default_title")
  const like = useLikePost(postId)
  const repost = useRepost(postId)
  const requireAuth = useRequireAuth()
  const viewerId = useAuthState().user?.id
  const isOwnPost = authorId != null && viewerId != null && authorId === viewerId
  const [repostMenuOpen, setRepostMenuOpen] = useState(false)
  const [repostAnchor, setRepostAnchor] = useState<AnchorRect | null>(null)
  const openRepostMenuAt = useCallback((rect: AnchorRect) => {
    setRepostAnchor(rect)
    setRepostMenuOpen(true)
  }, [])
  const { ref: repostAnchorRef, measure: measureRepostAnchor } = usePopoverAnchor(openRepostMenuAt)
  const closeRepostMenu = useCallback(() => setRepostMenuOpen(false), [])
  const openRepostMenu = useCallback(() => {
    if (measureRepostAnchor()) return
    setRepostAnchor(null)
    setRepostMenuOpen(true)
  }, [measureRepostAnchor])

  const sharePost = useSharePost()
  const onShare = useCallback(
    (path: string) => {
      sharePost.open({ title: shareTitle, path })
    },
    [sharePost, shareTitle],
  )

  const authNext = nextPath ?? postDetailPath(postId)
  const likeMutate = like.mutate
  const repostMutate = repost.mutate
  const actions = useMemo(
    () =>
      buildPostActionModel(
        { postId, counts, viewer },
        {
          onLike: (currently) => requireAuth(() => likeMutate(currently), { next: authNext }),
          onRepost: isOwnPost
            ? undefined
            : (currently) =>
                requireAuth(() => {
                  if (!onQuote) {
                    repostMutate(currently)
                    return
                  }
                  openRepostMenu()
                }, { next: authNext }),
          onComment,
          onShare,
        },
        { locale },
      ),
    [postId, counts, viewer, isOwnPost, requireAuth, authNext, likeMutate, repostMutate, onComment, onQuote, openRepostMenu, onShare, locale],
  )

  const reposted = viewer.reposted
  const toggleRepost = useCallback(() => repostMutate(reposted), [repostMutate, reposted])
  const startQuote = useCallback(() => onQuote?.(), [onQuote])
  const repostMenuItems: PopoverMenuItem[] = useMemo(() => {
    const run: Record<"repost" | "quote", () => void> = { repost: toggleRepost, quote: startQuote }
    return buildPostActionMenuModel(reposted, {
      repost: t("post_actions.repost"),
      undoRepost: t("post_actions.undo_repost"),
      quote: t("post_actions.quote_post"),
    }).map((item) => ({
      key: item.key,
      label: item.label,
      icon: REPOST_MENU_ICONS[item.key],
      onPress: run[item.key],
    }))
  }, [reposted, startQuote, t, toggleRepost])

  const renderButton = (action: PostActionModel) => (
    <PostActionButton
      key={action.key}
      action={action}
      label={t(ACTION_LABEL_KEYS[action.key])}
      buttonRef={action.key === "repost" ? repostAnchorRef : undefined}
      layout={layout}
      disabled={(action.key === "like" && like.isPending) || (action.key === "repost" && repost.isPending)}
    />
  )
  const byKey = new Map(actions.map((a) => [a.key, a]))
  const leading = layout.keys.flatMap((key) => {
    if (key === layout.trailing) return []
    const action = byKey.get(key)
    return action ? [action] : []
  })
  const trailing = layout.trailing ? byKey.get(layout.trailing) : undefined

  return (
    <View style={style}>
      <View style={variant === "reply" ? styles.rowReply : styles.row}>
        {leading.map(renderButton)}
        {trailing ? (
          <>
            <View style={styles.spacer} />
            {renderButton(trailing)}
          </>
        ) : null}
      </View>
      <PopoverMenu
        visible={repostMenuOpen}
        anchorRect={repostAnchor}
        items={repostMenuItems}
        accessibilityLabel={t("post_actions.menu_label")}
        returnFocusRef={repostAnchorRef}
        onClose={closeRepostMenu}
      />
    </View>
  )
}

function rowLayoutStyle(layout: PostActionLayout): ViewStyle {
  return {
    minHeight: layout.minHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: layout.justify,
    gap: layout.gap,
    marginLeft: -postActionGlyphInset(layout),
    marginRight: -postActionGlyphInset(layout),
  }
}

const useStyles = makeThemedStyles((t) => ({
  row: rowLayoutStyle(TIMELINE_LAYOUT),
  rowReply: rowLayoutStyle(REPLY_LAYOUT),
  spacer: {
    flex: 1,
  },
  action: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    borderRadius: t.radius.pill,
  },
  haloHovered: { backgroundColor: t.colors.fill },
  haloPressed: { backgroundColor: t.colors.fillPressed },
  haloActive: { backgroundColor: t.colors.fill },
  glyph: { position: "relative" },
  count: {
    minWidth: t.space["2"],
    flexShrink: 1,
  },
}))
