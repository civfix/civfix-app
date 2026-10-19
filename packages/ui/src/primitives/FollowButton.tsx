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
  style?: StyleProp<ViewStyle>
}

/**
 * A two-state Button: Follow is secondary (a list of people would otherwise be a column of primaries),
 * Following is the selected primary fill with a check.
 */
export function FollowButton({ personId, isFollowing, nextPath, size = "md", style }: FollowButtonProps) {
  const { t } = useT("profile-follow")
  const requireAuth = useRequireAuth()
  const follow = useFollowPerson(personId)
  const { mutate: mutateFollow } = follow

  const onPress = useCallback(() => {
    requireAuth(() => mutateFollow(isFollowing), { next: nextPath })
  }, [requireAuth, mutateFollow, isFollowing, nextPath])

  return (
    <Button
      label={isFollowing ? t("button.following") : t("button.follow")}
      icon={isFollowing ? iconMap.Check : iconMap.UserPlus}
      size={size === "sm" ? "compact" : "regular"}
      selected={isFollowing}
      loading={follow.isPending}
      onPress={onPress}
      style={style}
    />
  )
}
