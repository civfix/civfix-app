import React, { useCallback } from "react"
import type { StyleProp, ViewStyle } from "react-native"
import { iconMap } from "../typography"
import { useFollowPerson, useRequireAuth } from "../data"
import { useT } from "../i18n"
import { Button } from "./Button"

export interface FollowButtonProps {
  personId: string
  isFollowing: boolean
  nextPath: string
  size?: "sm" | "md"
  /**
   * `primary` on a profile, where following is the page's main action; `quiet` in lists, where a column of
   * filled buttons would shout (S33).
   */
  emphasis?: "primary" | "quiet"
  style?: StyleProp<ViewStyle>
}

/**
 * A two-state Button. Follow carries the emphasis the context gives it; Following steps down one level
 * (secondary on a profile, tertiary in a list) with a check, because a relationship you already have needs
 * no call to action, and a column of black "Following" pills made a followers list read as a wall of
 * primaries. In a list the two states then differ by fill as well as by word.
 */
export function FollowButton({ personId, isFollowing, nextPath, size = "md", emphasis = "quiet", style }: FollowButtonProps) {
  const { t } = useT("profile-follow")
  const requireAuth = useRequireAuth()
  const follow = useFollowPerson(personId)
  const { mutate: mutateFollow } = follow

  const variant = isFollowing
    ? emphasis === "primary"
      ? "secondary"
      : "tertiary"
    : emphasis === "primary"
      ? "primary"
      : "secondary"

  const onPress = useCallback(() => {
    requireAuth(() => mutateFollow(isFollowing), { next: nextPath })
  }, [requireAuth, mutateFollow, isFollowing, nextPath])

  return (
    <Button
      label={isFollowing ? t("button.following") : t("button.follow")}
      icon={isFollowing ? iconMap.Check : iconMap.UserPlus}
      size={size === "sm" ? "compact" : "regular"}
      variant={variant}
      edge={variant === "tertiary" ? "end" : undefined}
      success={isFollowing}
      loading={follow.isPending}
      onPress={onPress}
      style={style}
    />
  )
}
