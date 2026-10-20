import React from "react"
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"
import type { PostDTO } from "@civfix/contract"
import {
  ROW_A11Y_PROPS,
  WEB_ROW_FOCUS_INSET,
  focusRingProps,
  linkKeyProps,
  makeThemedStyles,
  stopPress,
  useTheme,
  webCursor,
  webTransition,
} from "../theme"
import { Text, Icon, ICON_SIZE, iconMap } from "../typography"
import { useT } from "../i18n"
import { Avatar } from "../primitives/Avatar"
import { PostActionBar } from "../primitives/PostActionBar"
import { useNavStore } from "../nav/useNavStore"
import { usePostMediaLightbox } from "../lightbox/usePostMediaLightbox"
import { PostOverflowMenu } from "./PostOverflowMenu"
import { usePostOverflowMenuState } from "./postCardActions"
import { useListTimeAgo } from "./useListTimeAgo"
import { useRowHover } from "./rowHover"
import { PostAttachments } from "./post/PostAttachments"
import { PostByline } from "./post/PostByline"
import { PostText } from "./post/PostText"
import { UnsaveButton } from "./post/UnsaveButton"
import { FEED_POST_LAYOUT, POST_AVATAR, type PostRowLayout } from "./post/postLayout"
import {
  buildPostCardModel,
  buildPostCardView,
  buildPostIdentity,
  identityA11yLabel,
  repostBodyText,
  repostSubjectAuthorId,
  type PostIdentity,
} from "./postCardModel"

export interface PostCardProps {
  post: PostDTO
  layout?: PostRowLayout
  onOpenPost?: (postId: string) => void
  onOpenPerson?: (personId: string) => void
  onOpenEvent?: (eventId: string) => void
  onOpenReport?: (reportId: string) => void
  /** On the Saved list: an unsave control in the byline. */
  unsavable?: boolean
  style?: StyleProp<ViewStyle>
}

const AVATAR_WEB_PROPS = Platform.OS === "web" ? ({ tabIndex: -1, "aria-hidden": true } as object) : null

/**
 * A post in a list (feed, profile, saved): byline, words, attachments, actions, on the page ground with a
 * hairline under it. No card: the row is the container, so a linked report or a quoted post is the only
 * framed thing inside it.
 */
export const PostCard = React.memo(function PostCard({
  post,
  layout = FEED_POST_LAYOUT,
  onOpenPost,
  onOpenPerson,
  onOpenEvent,
  onOpenReport,
  unsavable = false,
  style,
}: PostCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const push = useNavStore((state) => state.push)
  const { t } = useT("home-feed")
  const { menuOpen, menuAnchor, menuTrigger, openMenu, closeMenu, menuSubject } = usePostOverflowMenuState(post)
  const { hovered, hoverProps } = useRowHover()
  const timeAgo = useListTimeAgo()
  const model = React.useMemo(() => buildPostCardModel(post, t, { timeAgo }), [post, t, timeAgo])
  const view = React.useMemo(() => buildPostCardView(post, model), [post, model])
  const { isRepost, embedded, rowPostId, actionTargetId, openableOriginalId, media } = view

  const openPost = React.useCallback(
    (postId: string) => (onOpenPost ? onOpenPost(postId) : push({ kind: "post-thread", id: postId })),
    [onOpenPost, push],
  )
  const openPerson = React.useCallback(
    (personId: string) => (onOpenPerson ? onOpenPerson(personId) : push({ kind: "person", id: personId })),
    [onOpenPerson, push],
  )
  const openEvent = React.useCallback(
    (eventId: string) => (onOpenEvent ? onOpenEvent(eventId) : push({ kind: "cleanup", id: eventId })),
    [onOpenEvent, push],
  )
  const openReport = React.useCallback(
    (reportId: string) => (onOpenReport ? onOpenReport(reportId) : push({ kind: "pin", id: reportId })),
    [onOpenReport, push],
  )
  const openOriginal = React.useMemo(
    () => (openableOriginalId ? () => openPost(openableOriginalId) : undefined),
    [openableOriginalId, openPost],
  )
  const embeddedIdentity = React.useMemo(
    () =>
      embedded ? buildPostIdentity(embedded.author, embedded.organization, t, t("post_card.deleted_account")) : null,
    [embedded, t],
  )
  const identity: PostIdentity = isRepost && embeddedIdentity ? embeddedIdentity : model.identity
  const openIdentity = () => {
    if (identity.organization) {
      push({ kind: "org", slug: identity.organization.slug })
      return
    }
    if (identity.personId) openPerson(identity.personId)
  }
  const openActingPerson = () => {
    if (identity.personId) openPerson(identity.personId)
  }
  const onComment = React.useCallback(() => openPost(actionTargetId), [openPost, actionTargetId])
  const onQuote = React.useCallback(
    () => push({ kind: "composer", composerMode: "quote", targetPostId: actionTargetId }),
    [push, actionTargetId],
  )
  const openMedia = usePostMediaLightbox(media)
  const openReplyParent = () => {
    if (post.replyToId) openPost(post.replyToId)
  }

  const timeLabel = isRepost && embedded ? timeAgo(embedded.createdAt) : model.timeLabel
  const gutter = layout === "gutter"
  const bodyText = isRepost && embedded ? repostBodyText(embedded) : post.body ?? ""
  const unavailable = isRepost && embedded?.deleted === true

  const byline = (
    <PostByline
      identity={identity}
      t={t}
      detail={timeLabel}
      {...(gutter ? {} : { avatarSize: POST_AVATAR })}
      onOpenIdentity={openIdentity}
      onOpenActingPerson={openActingPerson}
      onOpenPost={() => openPost(rowPostId)}
      menu={{ label: t("post_card.more_a11y"), onPress: openMenu, buttonRef: menuTrigger.ref, open: menuOpen }}
      accessory={unsavable ? <UnsaveButton postId={post.id} /> : undefined}
    />
  )

  const content = (
    <View style={styles.content}>
      {gutter ? byline : null}
      {model.replyingToLabel && !isRepost ? (
        <Pressable
          onPress={(event) => {
            stopPress(event)
            openReplyParent()
          }}
          accessibilityRole="link"
          accessibilityLabel={model.replyingToLabel}
          hitSlop={4}
          {...focusRingProps}
          {...linkKeyProps(openReplyParent)}
          style={(state) => [styles.replyingTo, webCursor(false), state.pressed ? styles.pressed : null]}
        >
          <Text variant="footnote" numberOfLines={1}>
            {model.replyingToLabel}
          </Text>
        </Pressable>
      ) : null}
      {unavailable ? (
        <Text variant="body" color={th.colors.text2}>
          {t("post_card.unavailable")}
        </Text>
      ) : (
        <PostText
          body={bodyText}
          mentions={isRepost ? undefined : post.mentions}
          t={t}
          onOpenPerson={openPerson}
          clamp={model.bodyExpandable}
        />
      )}
      {model.resolutionLabel ? <Text variant="footnote">{model.resolutionLabel}</Text> : null}
      <PostAttachments
        t={t}
        density="row"
        media={media}
        onOpenMedia={openMedia}
        event={view.displayEvent}
        report={view.displayReport}
        quoted={!isRepost ? embedded : null}
        fixLayout={isRepost ? null : model.fixLayout}
        timeAgo={timeAgo}
        onOpenEvent={openEvent}
        onOpenReport={openReport}
        onOpenPost={openPost}
      />
      <PostActionBar
        postId={post.id}
        counts={post.counts}
        viewer={post.viewer}
        authorId={repostSubjectAuthorId(post)}
        title={post.report?.title ?? t("post_card.share_title", { name: post.author.name })}
        onComment={onComment}
        onQuote={onQuote}
      />
    </View>
  )

  return (
    <>
      <Pressable
        onPress={() => openPost(rowPostId)}
        {...ROW_A11Y_PROPS}
        {...hoverProps}
        style={(state) => [
          styles.row,
          WEB_ROW_FOCUS_INSET,
          webTransition,
          webCursor(false),
          hovered ? styles.rowHovered : null,
          state.pressed ? styles.rowPressed : null,
          style,
        ]}
      >
        {model.repostAttribution ? (
          <View style={styles.repostAttribution}>
            <Icon icon={iconMap.Repeat2} size="sm" color={th.colors.text2} />
            <Text variant="footnote" numberOfLines={1} style={styles.shrink}>
              {model.repostAttribution}
            </Text>
          </View>
        ) : null}

        {gutter ? (
          <View style={styles.gutterRow}>
            <Pressable
              onPress={(event) => {
                stopPress(event)
                openIdentity()
              }}
              accessibilityRole="link"
              accessibilityLabel={identityA11yLabel(identity, t)}
              {...focusRingProps}
              {...linkKeyProps(openIdentity)}
              {...AVATAR_WEB_PROPS}
              style={(state) => [styles.gutterAvatar, webCursor(false), state.pressed ? styles.pressed : null]}
            >
              <Avatar
                name={identity.avatarName}
                seed={identity.avatarSeed}
                photoUrl={identity.avatarUrl}
                gradient={identity.avatarGradient}
                size={POST_AVATAR}
                {...(identity.organization ? { style: styles.orgAvatar } : {})}
                decorative
              />
            </Pressable>
            {content}
          </View>
        ) : (
          <>
            {byline}
            {content}
          </>
        )}
      </Pressable>

      <View style={styles.separator} />

      <PostOverflowMenu
        visible={menuOpen}
        subject={menuSubject}
        anchorRect={menuAnchor}
        onClose={closeMenu}
        onOpenPerson={openPerson}
        onOpenOriginal={openOriginal}
      />
    </>
  )
})

const useStyles = makeThemedStyles((t) => ({
  row: {
    width: "100%",
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    gap: t.space["2"],
    backgroundColor: t.colors.bg,
  },
  rowHovered: {
    backgroundColor: t.colors.fill,
  },
  rowPressed: {
    backgroundColor: t.colors.fillPressed,
  },
  separator: Platform.OS === "web"
    ? { height: 1, backgroundColor: t.colors.separator }
    : { height: StyleSheet.hairlineWidth, backgroundColor: t.colors.separator },
  gutterRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
  },
  gutterAvatar: {
    borderRadius: t.radius.pill,
  },
  orgAvatar: {
    borderRadius: t.radius.sm,
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: t.space["2"],
  },
  replyingTo: {
    alignSelf: "flex-start",
  },
  repostAttribution: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingLeft: POST_AVATAR + t.space["3"] - ICON_SIZE.sm - t.space["2"],
  },
  shrink: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.62,
  },
}))
