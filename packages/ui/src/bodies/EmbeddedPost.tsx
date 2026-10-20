import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { TFunction } from "i18next"
import type { PostRefDTO } from "@civfix/contract"
import {
  focusRingProps,
  makeThemedStyles,
  stopPress,
  useTheme,
  webCursor,
  webHover,
  webTransition,
} from "../theme"
import { Text } from "../typography"
import { Avatar } from "../primitives/Avatar"
import { OrgAffiliationBadge } from "../primitives/OrgAffiliationBadge"
import { VerifiedBadge } from "../primitives/VerifiedBadge"
import { PostMediaGrid } from "./PostMediaGrid"
import { buildPostIdentity, type PostIdentity } from "./postCardModel"
import { embeddedPostA11yLabel } from "./embeddedPostLabel"
import { EMBED_AVATAR, POST_AVATAR } from "./post/postLayout"

const EMBEDDED_POST_BODY_CLAMP_LINES = 4
const MEDIA_MAX_HEIGHT = 220

export interface EmbeddedPostProps {
  post: PostRefDTO
  t: TFunction
  timeAgo: (iso: string) => string
  prominent?: boolean
  /** Off where the embed is context for the post below it, so the words lead and the photo is a tap away. */
  showMedia?: boolean
  onPress?: () => void
}

/**
 * Who and when on a post shown inside another surface (a quote, an open reply's parent, a chat): a small
 * avatar, the name and the age on one line, so an embedded post is recognisable as one at a glance.
 */
export function EmbeddedPostHeader({
  identity,
  showAvatar = true,
  createdAt,
  timeAgo,
  prominent = false,
}: {
  identity: PostIdentity
  showAvatar?: boolean
  createdAt: string
  timeAgo: (iso: string) => string
  prominent?: boolean
}) {
  const styles = useStyles()
  return (
      <View style={styles.header}>
        {showAvatar ? (
          <Avatar
            name={identity.avatarName}
            seed={identity.avatarSeed}
            photoUrl={identity.avatarUrl}
            gradient={identity.avatarGradient}
            size={prominent ? POST_AVATAR : EMBED_AVATAR}
            {...(identity.organization ? { style: styles.orgAvatar } : {})}
            decorative
          />
        ) : null}
        <Text variant="headline" numberOfLines={1} style={styles.author}>
          {identity.name}
        </Text>
        {identity.official ? <VerifiedBadge size="sm" /> : null}
        {identity.affiliation ? (
          <OrgAffiliationBadge organization={identity.affiliation} size="sm" interactive={false} />
        ) : null}
        {identity.viaLabel ? (
          <Text variant="footnote" numberOfLines={1} style={styles.handle}>
            {identity.viaLabel}
          </Text>
        ) : null}
        <Text variant="footnote" numeric style={styles.time}>{timeAgo(createdAt)}</Text>
      </View>
  )
}

export function EmbeddedPost({ post, t, timeAgo, prominent = false, showMedia = true, onPress }: EmbeddedPostProps) {
  const styles = useStyles()
  const th = useTheme()
  const identity = React.useMemo(
    () => buildPostIdentity(post.author, post.organization, t, t("post_card.deleted_account")),
    [post.author, post.organization, t],
  )

  const content = (
    <>
      <EmbeddedPostHeader
        identity={identity}
        showAvatar={post.author != null || identity.organization != null}
        createdAt={post.createdAt}
        timeAgo={timeAgo}
        prominent={prominent}
      />
      <Text
        variant="body"
        {...(prominent ? {} : { numberOfLines: EMBEDDED_POST_BODY_CLAMP_LINES })}
        color={post.deleted ? th.colors.text2 : th.colors.text}
        style={prominent ? styles.bodyProminent : styles.body}
      >
        {post.deleted ? t("post_card.unavailable") : post.excerpt}
      </Text>
      {showMedia && post.media.length > 0 && !post.deleted ? (
        <PostMediaGrid media={post.media} t={t} radius={th.radius.sm} maxHeight={MEDIA_MAX_HEIGHT} />
      ) : null}
    </>
  )

  if (!onPress) {
    return <View style={[styles.card, prominent ? styles.prominent : null]}>{content}</View>
  }

  const label = embeddedPostA11yLabel(t, {
    prominent,
    name: identity.name,
    excerpt: post.excerpt,
    deleted: post.deleted === true,
  })

  return (
    <Pressable
      onPress={(event) => {
        stopPress(event)
        onPress()
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...focusRingProps}
      style={(state) => [
        styles.card,
        prominent ? styles.prominent : null,
        webTransition,
        webCursor(false),
        webHover(state) ? styles.cardHovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      {content}
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    gap: t.space["2"],
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  cardHovered: {
    borderColor: t.colors.outline,
    backgroundColor: t.colors.fill,
  },
  prominent: {
    gap: t.space["2"],
    paddingHorizontal: t.space.hair,
    paddingVertical: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
  },
  pressed: {
    opacity: 0.62,
  },
  orgAvatar: {
    borderRadius: t.radius.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  author: {
    flexShrink: 1,
  },
  handle: {
    flexShrink: 1,
    color: t.colors.text2,
  },
  time: {
    flexShrink: 0,
    color: t.colors.text2,
  },
  body: {
    ...t.type.body,
  },
  bodyProminent: {
    ...t.type.body,
  },
}))
