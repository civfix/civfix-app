import React from "react"
import { Image, View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Icon, iconMap } from "../typography"
import { Avatar } from "./Avatar"
import { resolveThreadAvatar, type ThreadAvatarInput } from "./threadAvatarResolve"

/**
 * A conversation's mark. A DM is the other person's avatar; a room is a neutral disc whose glyph says what
 * kind of room it is (group, channel, event chat, report chat), so the kind is legible without a hashed
 * colour that means nothing. A group or channel with its own photo shows the photo.
 */
export function ThreadAvatar({
  thread,
  size = 40,
  photoUrl,
}: {
  thread: ThreadAvatarInput
  size?: number
  /** A room's own photo (a group's or channel's avatar), when the caller has it. */
  photoUrl?: string | null
}) {
  const styles = useStyles()
  const t = useTheme()
  const a = resolveThreadAvatar(thread)
  if (!a.isGroup) {
    return (
      <Avatar
        name={a.name}
        seed={a.seed}
        photoUrl={a.photoUrl}
        gradient={a.gradient}
        size={size}
        decorative
      />
    )
  }
  const frame = { width: size, height: size, borderRadius: size / 2 }
  if (photoUrl) {
    return <Image source={{ uri: photoUrl }} style={[styles.photo, frame]} resizeMode="cover" accessibilityIgnoresInvertColors />
  }
  return (
    <View style={[styles.mark, frame]} aria-hidden importantForAccessibility="no">
      <Icon icon={iconMap[a.glyph]} size={size >= 40 ? "md" : "sm"} color={t.colors.text2} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  mark: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.fill,
  },
  photo: {
    backgroundColor: t.colors.fill,
  },
}))
