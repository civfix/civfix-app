import React from "react"
import { Platform, StyleSheet, View } from "react-native"
import type { TFunction } from "i18next"
import type { PostDTO, PostRefDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../../theme"
import { Text, Icon, ICON_SIZE, iconMap } from "../../typography"
import { useLocale, useT } from "../../i18n"
import { PostActionBar } from "../../primitives/PostActionBar"
import { SectionHeader } from "../../primitives/SectionHeader"
import type { DetailEntry } from "../../nav/types"
import { EmbeddedPost } from "../EmbeddedPost"
import { buildComposerQuoteRef } from "../postComposerModel"
import { buildPostCardModel, repostSubjectAuthorId } from "../postCardModel"
import { PostOverflowMenu } from "../PostOverflowMenu"
import { usePostRowActions } from "../postCardActions"
import { focalTimestamp } from "../relativeTime"
import { normalizeHandle } from "../mentionText"
import { useListTimeAgo } from "../useListTimeAgo"
import { PostAttachments } from "../post/PostAttachments"
import { PostByline } from "../post/PostByline"
import { PostText } from "../post/PostText"
import { POST_AVATAR } from "../post/postLayout"

export type ThreadFocalParent = PostDTO | PostRefDTO | null

export interface ThreadFocalPostProps {
  post: PostDTO
  parent: ThreadFocalParent
  onFocusComposer: () => void
  onOpenEntry?: (entry: DetailEntry) => void
  onDeleted?: () => void
}

function parentDeleted(parent: NonNullable<ThreadFocalParent>): boolean {
  return (parent as PostRefDTO).deleted === true
}

function ReplyToLine({
  parent,
  t,
  timeAgo,
  openEntry,
}: {
  parent: NonNullable<ThreadFocalParent>
  t: TFunction
  timeAgo: (iso: string) => string
  openEntry: (entry: DetailEntry) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  if (parentDeleted(parent)) {
    return (
      <Text variant="footnote" numberOfLines={1}>
        {t("thread.parent_unavailable")}
      </Text>
    )
  }
  const author = parent.author
  const handle = author?.handle ? normalizeHandle(author.handle) : null
  const label = handle
    ? t("thread.replying_to", { handle: `@${handle}` })
    : t("thread.replying_to_name", { name: author?.name ?? t("post_card.deleted_account") })
  const openParent = () => openEntry({ kind: "post-thread", id: parent.id })
  return (
    <View style={styles.parent}>
      <View style={styles.replyTo}>
        <Icon icon={iconMap.CornerUpLeft} size="sm" color={th.colors.text2} />
        <Text variant="footnote" numberOfLines={1} style={styles.shrink}>
          {label}
        </Text>
      </View>
      <EmbeddedPost
        post={"excerpt" in parent ? parent : buildComposerQuoteRef(parent)}
        t={t}
        timeAgo={timeAgo}
        showMedia={false}
        onPress={openParent}
      />
    </View>
  )
}

/**
 * The open post: the same anatomy as its row in the feed (byline, words, attachments, actions), with the
 * whole body, the exact time instead of an age, and the counts on the actions themselves. A repost opens on
 * its original, framed as the post it quotes. The replies follow under their own header.
 */
export function ThreadFocalPost({ post, parent, onFocusComposer, onOpenEntry, onDeleted }: ThreadFocalPostProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("home-feed")
  const { locale } = useLocale()
  const timeAgo = useListTimeAgo()
  const model = React.useMemo(() => buildPostCardModel(post, t, { timeAgo }), [post, t, timeAgo])
  const isRepost = model.variant === "repost" && model.embeddedPost != null
  const identity = model.identity
  const { openEntry, openPerson, onQuote, openIdentity, openActingPerson, menu, media, openMedia } =
    usePostRowActions({ post, identity, onOpenEntry })
  const { menuOpen, menuAnchor, menuTrigger, openMenu, closeMenu, menuSubject } = menu
  const embedded = model.embeddedPost
  const openOriginal = React.useMemo(
    () =>
      isRepost && embedded && !embedded.deleted
        ? () => openEntry({ kind: "post-thread", id: embedded.id })
        : undefined,
    [isRepost, embedded, openEntry],
  )
  const timestamp = focalTimestamp(post.createdAt, locale)

  return (
    <View style={styles.root}>
      {parent ? <ReplyToLine parent={parent} t={t} timeAgo={timeAgo} openEntry={openEntry} /> : null}

      {model.repostAttribution ? (
        <View style={styles.repostAttribution}>
          <Icon icon={iconMap.Repeat2} size="sm" color={th.colors.text2} />
          <Text variant="footnote" numberOfLines={1} style={styles.shrink}>
            {model.repostAttribution}
          </Text>
        </View>
      ) : null}

      <PostByline
        identity={identity}
        t={t}
        detail={identity.viaLabel ? null : identity.handleLabel}
        avatarSize={POST_AVATAR}
        onOpenIdentity={openIdentity}
        onOpenActingPerson={openActingPerson}
        menu={{ label: t("post_card.more_a11y"), onPress: openMenu, buttonRef: menuTrigger.ref, open: menuOpen }}
      />

      {isRepost && embedded ? (
        <EmbeddedPost
          post={embedded}
          t={t}
          timeAgo={timeAgo}
          onPress={() => openEntry({ kind: "post-thread", id: embedded.id })}
        />
      ) : (
        <>
          <PostText body={post.body ?? ""} mentions={post.mentions} t={t} onOpenPerson={openPerson} />
          {model.resolutionLabel ? <Text variant="footnote">{model.resolutionLabel}</Text> : null}
          <PostAttachments
            t={t}
            density="focal"
            media={media}
            onOpenMedia={openMedia}
            event={post.event ?? null}
            report={post.report ?? null}
            quoted={embedded}
            fixLayout={model.fixLayout}
            eventVariant="detail"
            timeAgo={timeAgo}
            onOpenEvent={(id) => openEntry({ kind: "cleanup", id })}
            onOpenReport={(id) => openEntry({ kind: "pin", id })}
            onOpenPost={(id) => openEntry({ kind: "post-thread", id })}
          />
        </>
      )}

      {timestamp ? (
        <View style={styles.timestampRow}>
          <Text variant="footnote" numeric>
            {timestamp}
          </Text>
          {post.editedAt != null ? <Text variant="footnote">{t("thread.edited")}</Text> : null}
        </View>
      ) : null}

      <PostActionBar
        postId={post.id}
        counts={post.counts}
        viewer={post.viewer}
        authorId={repostSubjectAuthorId(post)}
        title={post.report?.title ?? t("post_card.share_title", { name: post.author.name })}
        onComment={onFocusComposer}
        onQuote={onQuote}
        style={styles.actions}
      />

      <View style={styles.rule} />
      <SectionHeader title={t("thread.replies")} style={styles.repliesHeader} />

      <PostOverflowMenu
        visible={menuOpen}
        subject={menuSubject}
        anchorRect={menuAnchor}
        onClose={closeMenu}
        onOpenPerson={openPerson}
        onOpenOriginal={openOriginal}
        onDeleted={onDeleted}
      />
    </View>
  )
}

export function ThreadFocalSkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.root} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.skeletonByline}>
        <View style={styles.skeletonAvatar} />
        <View style={styles.skeletonCopy}>
          <View style={[styles.skeletonBar, styles.skeletonName]} />
          <View style={[styles.skeletonBar, styles.skeletonHandle]} />
        </View>
      </View>
      <View style={[styles.skeletonBar, styles.skeletonLineFull]} />
      <View style={[styles.skeletonBar, styles.skeletonLineFull]} />
      <View style={[styles.skeletonBar, styles.skeletonLineShort]} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    gap: t.space["3"],
  },
  shrink: {
    flexShrink: 1,
  },
  parent: {
    gap: t.space["2"],
  },
  replyTo: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  repostAttribution: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingLeft: POST_AVATAR + t.space["3"] - ICON_SIZE.sm - t.space["2"],
  },
  timestampRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  actions: {
    marginTop: -t.space["2"],
  },
  rule: {
    marginHorizontal: -t.space["4"],
    height: Platform.OS === "web" ? 1 : StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginTop: -t.space["3"],
  },
  repliesHeader: {
    marginTop: t.space["1"],
  },
  skeletonByline: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  skeletonAvatar: {
    width: POST_AVATAR,
    height: POST_AVATAR,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
  },
  skeletonCopy: {
    flex: 1,
    gap: t.space["2"],
  },
  skeletonBar: {
    height: t.space["3"],
    borderRadius: t.radius.xs,
    backgroundColor: t.colors.fill,
  },
  skeletonName: { width: 120 },
  skeletonHandle: { width: 72 },
  skeletonLineFull: { width: "100%" },
  skeletonLineShort: { width: "60%" },
}))
