import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { PostDTO } from "@civfix/contract"
import {
  focusRingProps,
  makeThemedStyles,
  ROW_A11Y_PROPS,
  stopPress,
  WEB_ROW_FOCUS_INSET,
  webCursor,
  webTransition,
} from "../../theme"
import { useT } from "../../i18n"
import { Avatar } from "../../primitives/Avatar"
import { PostActionBar } from "../../primitives/PostActionBar"
import type { DetailEntry } from "../../nav/types"
import { PostOverflowMenu } from "../PostOverflowMenu"
import { usePostRowActions } from "../postCardActions"
import { buildPostIdentity, identityA11yLabel, repostSubjectAuthorId } from "../postCardModel"
import { PostAttachments } from "../post/PostAttachments"
import { PostByline } from "../post/PostByline"
import { PostText } from "../post/PostText"
import { NESTED_REPLY_AVATAR, REPLY_AVATAR } from "../post/postLayout"
import { useRowHover } from "../rowHover"
import { useListTimeAgo } from "../useListTimeAgo"
import type { ThreadRailSegment } from "./threadModel"

export interface ThreadReplyRowProps {
  post: PostDTO
  rail: ThreadRailSegment
  hairline?: boolean
  isOptimistic?: boolean
  onOpenEntry?: (entry: DetailEntry) => void
  onDeleted?: (postId: string) => void
}

/**
 * A reply in a thread: the post anatomy at reply size (32pt avatar in a gutter, a one-line byline, words,
 * attachments, Reply and Like). The author's answer to a reply is indented under it by one avatar column
 * with a smaller avatar, so the one level of nesting reads from position, not from a connector line.
 */
export const ThreadReplyRow = React.memo(function ThreadReplyRow({
  post,
  rail,
  hairline = true,
  isOptimistic = false,
  onOpenEntry,
  onDeleted,
}: ThreadReplyRowProps) {
  const styles = useStyles()
  const { hovered, hoverProps } = useRowHover()
  const { t } = useT("home-feed")
  const timeAgo = useListTimeAgo()
  const nested = rail.above
  const identity = React.useMemo(
    () => buildPostIdentity(post.author, post.organization, t, t("post_card.deleted_account")),
    [post.author, post.organization, t],
  )
  const { openEntry, openPerson, onQuote, openIdentity, openActingPerson, menu, media, openMedia } =
    usePostRowActions({ post, identity, onOpenEntry })
  const { menuOpen, menuAnchor, menuTrigger, openMenu, closeMenu, menuSubject } = menu
  const openThread = React.useCallback(
    () => openEntry({ kind: "post-thread", id: post.id }),
    [openEntry, post.id],
  )
  const onMenuDeleted = React.useCallback(() => onDeleted?.(post.id), [onDeleted, post.id])
  const avatarSize = nested ? NESTED_REPLY_AVATAR : REPLY_AVATAR

  return (
    <>
      <Pressable
        onPress={openThread}
        disabled={isOptimistic}
        {...ROW_A11Y_PROPS}
        {...hoverProps}
        style={(state) => [
          styles.outer,
          hairline ? styles.outerRule : null,
          isOptimistic ? styles.outerOptimistic : null,
          WEB_ROW_FOCUS_INSET,
          webTransition,
          webCursor(isOptimistic),
          !isOptimistic && hovered ? styles.outerHovered : null,
          !isOptimistic && state.pressed ? styles.outerPressed : null,
        ]}
      >
        <View style={[styles.row, nested ? styles.rowNested : null]}>
          <Pressable
            onPress={(event) => {
              stopPress(event)
              openIdentity()
            }}
            accessibilityRole="link"
            accessibilityLabel={identityA11yLabel(identity, t)}
            hitSlop={5}
            {...focusRingProps}
            style={({ pressed }) => (pressed ? styles.pressed : null)}
          >
            <Avatar
              name={identity.avatarName}
              seed={identity.avatarSeed}
              photoUrl={identity.avatarUrl}
              gradient={identity.avatarGradient}
              size={avatarSize}
              {...(identity.organization ? { style: styles.orgAvatar } : {})}
              decorative
            />
          </Pressable>

          <View style={styles.content}>
            <PostByline
              identity={identity}
              t={t}
              detail={isOptimistic ? t("thread.sending") : timeAgo(post.createdAt)}
              onOpenIdentity={openIdentity}
              onOpenActingPerson={openActingPerson}
              {...(isOptimistic
                ? {}
                : {
                    menu: {
                      label: t("post_card.more_a11y"),
                      onPress: openMenu,
                      buttonRef: menuTrigger.ref,
                      open: menuOpen,
                    },
                  })}
            />
            <PostText body={post.body ?? ""} mentions={post.mentions} t={t} onOpenPerson={openPerson} />
            <PostAttachments
              t={t}
              density="reply"
              media={media}
              onOpenMedia={openMedia}
              event={post.event ?? null}
              report={post.report ?? null}
              quoted={null}
              timeAgo={timeAgo}
              onOpenEvent={(id) => openEntry({ kind: "cleanup", id })}
              onOpenReport={(id) => openEntry({ kind: "pin", id })}
              onOpenPost={(id) => openEntry({ kind: "post-thread", id })}
            />
            <View pointerEvents={isOptimistic ? "none" : "auto"}>
              <PostActionBar
                variant="reply"
                postId={post.id}
                counts={post.counts}
                viewer={post.viewer}
                authorId={repostSubjectAuthorId(post)}
                title={post.report?.title ?? t("post_card.share_title", { name: post.author.name })}
                onComment={openThread}
                onQuote={onQuote}
              />
            </View>
          </View>
        </View>
      </Pressable>

      <PostOverflowMenu
        visible={menuOpen}
        subject={menuSubject}
        anchorRect={menuAnchor}
        onClose={closeMenu}
        onOpenPerson={openPerson}
        onDeleted={onMenuDeleted}
      />
    </>
  )
})

const useStyles = makeThemedStyles((t) => ({
  orgAvatar: {
    borderRadius: t.radius.sm,
  },
  outer: {
    backgroundColor: t.colors.bg,
  },
  outerRule: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  outerHovered: {
    backgroundColor: t.colors.fill,
  },
  outerPressed: {
    backgroundColor: t.colors.fillPressed,
  },
  outerOptimistic: {
    opacity: 0.55,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
  },
  rowNested: {
    paddingLeft: t.space["4"] + REPLY_AVATAR + t.space["3"],
    paddingTop: 0,
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: t.space["1"],
  },
  pressed: {
    opacity: 0.6,
  },
}))
