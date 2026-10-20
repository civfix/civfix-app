import React from "react"
import { View } from "react-native"
import type { UserProfileDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../../theme"
import { Text, iconMap } from "../../typography"
import { Button, FollowButton, IconButton } from "../../primitives"
import { useT } from "../../i18n"
import type { PersonModeration } from "./usePersonModeration"

/**
 * Follow and Message at one height from the shared Button, then the overflow (Block, Flag profile). A
 * blocked person shows why the actions are gone and the one way back, Unblock, without opening the menu.
 */
export function PersonActions({
  profile,
  profilePath,
  onMessage,
  onUnblock,
  unblockPending,
  menuAnchorRef,
  menuOpen,
  onOpenMenu,
}: {
  profile: UserProfileDTO
  profilePath: string
  onMessage: () => void
  onUnblock: () => void
  unblockPending: boolean
  menuAnchorRef: PersonModeration["menuAnchorRef"]
  menuOpen: boolean
  onOpenMenu: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("profile-person")
  return (
    <>
      {profile.blockedByMe ? (
        <View style={styles.blocked}>
          <Text variant="footnote" color={th.colors.text2} style={styles.blockedText}>
            {t("blocked.label")}
          </Text>
          <Button
            label={t("menu.unblock")}
            variant="secondary"
            size="compact"
            loading={unblockPending}
            onPress={onUnblock}
          />
        </View>
      ) : (
        <>
          <FollowButton
            personId={profile.id}
            isFollowing={profile.isFollowing}
            nextPath={profilePath}
            size="md"
            emphasis="primary"
            style={styles.grow}
          />
          <Button
            label={t("actions.message")}
            accessibilityLabel={t("actions.message_a11y", { name: profile.name })}
            icon={iconMap.MessageCircle}
            variant="secondary"
            onPress={onMessage}
            style={styles.grow}
          />
        </>
      )}
      <IconButton
        ref={menuAnchorRef}
        icon={iconMap.Ellipsis}
        accessibilityLabel={t("actions.more_options")}
        expanded={menuOpen}
        onPress={onOpenMenu}
      />
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  grow: {
    flex: 1,
  },
  blockedText: {
    flex: 1,
  },
  blocked: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
}))
