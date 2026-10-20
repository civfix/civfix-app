import React, { useCallback } from "react"
import { Pressable, View } from "react-native"
import { MIN_TOUCH_TARGET, focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../../theme"
import { Avatar } from "../../primitives"
import { Text } from "../../typography"
import { useMyProfile } from "../../data"
import { useT } from "../../i18n"
import { useNavStore } from "../../nav"
import { selectPostComposerDraft, usePostComposerStore } from "../postComposerStore"
import { POST_AVATAR } from "../post/postLayout"
import { composerEntryFor } from "./inlineComposerModel"

/**
 * The feed's one way in to writing a post, on every layout: the reader's avatar and a prompt that opens the
 * composer. It is not a second composer: posting, photos, linking and "post as" live in one screen, so a
 * post is written the same way on a phone and in the desktop panel. A draft left in reply or quote mode
 * reopens in that mode.
 */
export function InlineComposer() {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("post-composer")
  const profile = useMyProfile().data?.profile
  const openComposer = useCallback(() => {
    const draft = selectPostComposerDraft(usePostComposerStore.getState())
    useNavStore.getState().push({ kind: "composer", ...composerEntryFor(draft) })
  }, [])

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("launcher_a11y")}
      onPress={openComposer}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        webTransition,
        webCursor(false),
        webHover(state) ? styles.hovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      <Avatar
        name={profile?.name ?? t("post_as.personal")}
        seed={profile?.id}
        photoUrl={profile?.avatarUrl}
        gradient={profile?.avatar ?? null}
        size={POST_AVATAR}
        decorative
      />
      <View style={styles.prompt}>
        <Text variant="body" color={th.colors.text3} numberOfLines={1}>
          {t("mode.post.placeholder")}
        </Text>
      </View>
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["3"],
  },
  hovered: { opacity: 0.86 },
  pressed: { opacity: 0.72 },
  prompt: {
    flex: 1,
    minWidth: 0,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.md,
    backgroundColor: t.colors.fill,
  },
}))
