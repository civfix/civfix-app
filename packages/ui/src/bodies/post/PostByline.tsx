import React from "react"
import { Platform, Pressable, View, type StyleProp, type View as RNView, type ViewStyle } from "react-native"
import type { TFunction } from "i18next"
import { focusRingProps, linkKeyProps, makeThemedStyles, stopPress, webCursor } from "../../theme"
import { Text } from "../../typography"
import { Avatar } from "../../primitives/Avatar"
import { OrgAffiliationBadge } from "../../primitives/OrgAffiliationBadge"
import { VerifiedBadge } from "../../primitives/VerifiedBadge"
import { POST_OVERFLOW_ROW_LIFT, PostOverflowButton } from "../../primitives/PostOverflowButton"
import { POST_CARD_RHYTHM } from "../../primitives/postCardRhythm"
import { identityA11yLabel, type PostIdentity } from "../postCardModel"

const AVATAR_WEB_PROPS = Platform.OS === "web" ? ({ tabIndex: -1, "aria-hidden": true } as object) : null

export interface PostBylineMenu {
  label: string
  onPress: () => void
  buttonRef: React.Ref<RNView>
  open: boolean
}

export interface PostBylineProps {
  identity: PostIdentity
  t: TFunction
  /** The quiet second fact after the name: the post's age in a list, the @handle on the open post. */
  detail: string | null
  /** Present when the byline draws the avatar itself (the stacked layout); a gutter row draws its own. */
  avatarSize?: number
  onOpenIdentity: () => void
  onOpenActingPerson: () => void
  /** The age links to the post, as on every social timeline; absent where the post is already open. */
  onOpenPost?: () => void
  menu?: PostBylineMenu
  /** A control that belongs to this list's reason for showing the post (unsave on Saved), before the ⋯. */
  accessory?: React.ReactNode
  style?: StyleProp<ViewStyle>
}

/**
 * Who posted and when, the first line of every post face. The name leads in `headline`; the age (or the
 * handle) follows as a quieter `footnote`, separated by space and weight rather than a glyph. An org post
 * names the org and then the person who wrote it ("via @priyaktown"), the one place a middot joins two
 * peers. In the stacked layout the avatar and the name/age pair sit side by side; in a gutter row the
 * byline is one line and the row draws the avatar.
 */
export function PostByline({
  identity,
  t,
  detail,
  avatarSize,
  onOpenIdentity,
  onOpenActingPerson,
  onOpenPost,
  menu,
  accessory,
  style,
}: PostBylineProps) {
  const styles = useStyles()
  const stacked = avatarSize != null
  const linkable = identity.organization != null || identity.personId != null

  const name = (
    <Pressable
      onPress={(event) => {
        stopPress(event)
        onOpenIdentity()
      }}
      disabled={!linkable}
      accessibilityRole="link"
      accessibilityLabel={identityA11yLabel(identity, t)}
      hitSlop={4}
      {...focusRingProps}
      {...linkKeyProps(onOpenIdentity)}
      style={(state) => [styles.name, webCursor(!linkable), state.pressed ? styles.pressed : null]}
    >
      <Text variant="headline" numberOfLines={1} style={styles.nameText}>
        {identity.name}
      </Text>
      {identity.official ? <VerifiedBadge size="sm" /> : null}
      {identity.affiliation ? (
        <OrgAffiliationBadge organization={identity.affiliation} size="sm" interactive={false} />
      ) : null}
    </Pressable>
  )

  const via = identity.viaLabel ? (
    <Pressable
      onPress={(event) => {
        stopPress(event)
        onOpenActingPerson()
      }}
      disabled={!identity.personId}
      accessibilityRole="link"
      accessibilityLabel={t("post_card.profile_a11y", { name: identity.personName })}
      hitSlop={4}
      {...focusRingProps}
      {...linkKeyProps(onOpenActingPerson)}
      style={(state) => [styles.shrink, webCursor(!identity.personId), state.pressed ? styles.pressed : null]}
    >
      <Text variant="footnote" numberOfLines={1}>
        {identity.viaLabel}
      </Text>
    </Pressable>
  ) : null

  const detailText = detail ? (
    onOpenPost ? (
      <Pressable
        onPress={(event) => {
          stopPress(event)
          onOpenPost()
        }}
        accessibilityRole="link"
        accessibilityLabel={t("post_card.permalink_a11y", { time: detail })}
        hitSlop={6}
        {...focusRingProps}
        {...linkKeyProps(onOpenPost)}
        style={(state) => [styles.fixed, webCursor(false), state.pressed ? styles.pressed : null]}
      >
        <Text variant="footnote" numeric numberOfLines={1}>
          {detail}
        </Text>
      </Pressable>
    ) : (
      <Text variant="footnote" numberOfLines={1} style={styles.shrink}>
        {detail}
      </Text>
    )
  ) : null

  const meta =
    via || detailText ? (
      <View style={styles.meta}>
        {via}
        {via && detailText ? <Text variant="footnote">{"·"}</Text> : null}
        {detailText}
      </View>
    ) : null

  const overflow = menu ? (
    <PostOverflowButton label={menu.label} onPress={menu.onPress} buttonRef={menu.buttonRef} expanded={menu.open} />
  ) : null

  if (!stacked) {
    return (
      <View style={[styles.inline, POST_OVERFLOW_ROW_LIFT, style]}>
        {name}
        {meta}
        <View style={styles.spacer} />
        {accessory}
        {overflow}
      </View>
    )
  }

  return (
    <View style={[styles.stacked, POST_OVERFLOW_ROW_LIFT, style]}>
      <Pressable
        onPress={(event) => {
          stopPress(event)
          onOpenIdentity()
        }}
        disabled={!linkable}
        accessibilityRole="link"
        accessibilityLabel={identityA11yLabel(identity, t)}
        {...focusRingProps}
        {...linkKeyProps(onOpenIdentity)}
        {...AVATAR_WEB_PROPS}
        style={(state) => [webCursor(!linkable), state.pressed ? styles.pressed : null]}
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
      <View style={styles.stackedCopy}>
        {name}
        {meta}
      </View>
      {accessory}
      {overflow}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    minHeight: POST_CARD_RHYTHM.metaRowMinHeight,
  },
  stacked: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  stackedCopy: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: t.space["1"],
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "100%",
    borderRadius: t.radius.xs,
  },
  nameText: {
    flexShrink: 1,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    flexShrink: 1,
    minWidth: 0,
  },
  shrink: {
    flexShrink: 1,
    minWidth: 0,
  },
  fixed: {
    flexShrink: 0,
  },
  spacer: {
    flex: 1,
    minWidth: 0,
  },
  orgAvatar: {
    borderRadius: t.radius.sm,
  },
  pressed: {
    opacity: 0.62,
  },
}))
