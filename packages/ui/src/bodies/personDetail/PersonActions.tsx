import React from "react"
import { View, Pressable } from "react-native"
import type { UserProfileDTO } from "@civfix/contract"
import { useTheme, focusRingProps } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { FollowButton } from "../../primitives"
import { useT } from "../../i18n"
import type { PersonModeration } from "./usePersonModeration"
import { usePersonDetailStyles } from "./personDetailStyles"

export function PersonActions({
  profile,
  profilePath,
  onMessage,
  menuAnchorRef,
  menuOpen,
  onOpenMenu,
}: {
  profile: UserProfileDTO
  profilePath: string
  onMessage: () => void
  menuAnchorRef: PersonModeration["menuAnchorRef"]
  menuOpen: boolean
  onOpenMenu: () => void
}) {
  const styles = usePersonDetailStyles()
  const th = useTheme()
  const { t } = useT("profile-person")
  return (
    <View style={styles.actions}>
      {profile.blockedByMe ? (
        <Text variant="footnoteStrong" style={styles.blockedLabel}>{t("blocked.label")}</Text>
      ) : (
        <>
          <FollowButton
            personId={profile.id}
            isFollowing={profile.isFollowing}
            nextPath={profilePath}
            size="md"
            style={styles.followAction}
          />
          <Pressable
            onPress={onMessage}
            accessibilityRole="button"
            accessibilityLabel={t("actions.message_a11y", { name: profile.name })}
            {...focusRingProps}
            style={({ pressed }) => [styles.secondary, pressed ? styles.secondaryPressed : null]}
          >
            <Icon icon={iconMap.MessageCircle} size="md" color={th.colors.text} />
            <Text variant="headline" style={styles.secondaryText}>{t("actions.message")}</Text>
          </Pressable>
        </>
      )}
      <Pressable
        ref={menuAnchorRef}
        onPress={onOpenMenu}
        accessibilityRole="button"
        accessibilityLabel={t("actions.more_options")}
        accessibilityState={{ expanded: menuOpen }}
        {...focusRingProps}
        style={({ pressed }) => [styles.overflowBtn, pressed ? styles.secondaryPressed : null]}
      >
        <Icon icon={iconMap.Ellipsis} size="md" color={th.colors.text} />
      </Pressable>
    </View>
  )
}
