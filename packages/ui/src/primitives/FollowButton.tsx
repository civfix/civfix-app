import React, { useCallback } from "react"
import { Pressable, ActivityIndicator, type StyleProp, type ViewStyle } from "react-native"
import {
  makeThemedStyles,
  useTheme,
  webCursor,
  webTransition,
  webHover,
  webNoSelect,
  focusRingProps,
  hitSlopToTarget,
  HOVERED_OPACITY,
  PRESSED_OPACITY_SUBTLE,
} from "../theme"
import { colorSchemes } from "../theme/schemes"
import { Text, Icon, iconMap } from "../typography"
import { useFollowPerson, useRequireAuth } from "../data"
import { useT } from "../i18n"
import { BUTTON_HEIGHT } from "./Button"

const SM_HIT_SLOP = hitSlopToTarget(BUTTON_HEIGHT.compact)
const MD_HIT_SLOP = hitSlopToTarget(BUTTON_HEIGHT.regular)

export interface FollowButtonProps {
  personId: string
  isFollowing: boolean
  nextPath: string
  size?: "sm" | "md"
  style?: StyleProp<ViewStyle>
}

/**
 * Main's Follow pill, the same in every list, on profiles and in an event's host block: Follow is the call
 * to action in the accent; Following is a state reached, drawn in the sign-up green like the Going pill. Its
 * heights are the Button's, so it sits on one line with a Message or RSVP beside it.
 */
export function FollowButton({ personId, isFollowing, nextPath, size = "md", style }: FollowButtonProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("profile-follow")
  const requireAuth = useRequireAuth()
  const follow = useFollowPerson(personId)
  const { mutate: mutateFollow } = follow

  const onPress = useCallback(() => {
    requireAuth(() => mutateFollow(isFollowing), { next: nextPath })
  }, [requireAuth, mutateFollow, isFollowing, nextPath])

  const compact = size === "sm"
  const fg = isFollowing ? th.colors.success : th.colors.onAction

  return (
    <Pressable
      onPress={onPress}
      disabled={follow.isPending}
      accessibilityRole="button"
      accessibilityState={{ selected: isFollowing, busy: follow.isPending }}
      accessibilityLabel={isFollowing ? t("button.following") : t("button.follow")}
      hitSlop={compact ? SM_HIT_SLOP : MD_HIT_SLOP}
      {...focusRingProps}
      style={(state) => [
        styles.base,
        webTransition,
        webCursor(follow.isPending),
        compact ? styles.sm : styles.md,
        isFollowing ? styles.following : styles.idle,
        webHover(state) && !follow.isPending ? styles.hovered : null,
        state.pressed ? styles.pressed : null,
        style,
      ]}
    >
      {follow.isPending ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          <Icon icon={isFollowing ? iconMap.Check : iconMap.UserPlus} size="sm" color={fg} />
          <Text variant="footnoteStrong" color={fg} style={webNoSelect}>
            {isFollowing ? t("button.following") : t("button.follow")}
          </Text>
        </>
      )}
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["1"],
    borderRadius: t.radius.pill,
  },
  sm: {
    paddingHorizontal: t.space["4"],
    height: BUTTON_HEIGHT.compact,
  },
  md: {
    paddingHorizontal: t.space["5"],
    height: BUTTON_HEIGHT.regular,
  },
  idle: {
    backgroundColor: t.colors.action,
  },
  following: {
    backgroundColor: colorSchemes[t.scheme].semantic.successWash,
  },
  hovered: {
    opacity: HOVERED_OPACITY,
  },
  pressed: {
    opacity: PRESSED_OPACITY_SUBTLE,
  },
}))
