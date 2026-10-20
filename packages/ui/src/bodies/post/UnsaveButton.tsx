import React from "react"
import { Bookmark } from "lucide-react-native/icons"
import type { LucideIcon } from "../../typography"
import { useT } from "../../i18n"
import { IconButton } from "../../primitives/IconButton"
import { useSavePost } from "../../data/hooks/posts"

/** The saved state drawn the way a like is: the glyph filled. */
const FilledBookmark = ((props: React.ComponentProps<typeof Bookmark>) => (
  <Bookmark {...props} fill={props.color} />
)) as unknown as LucideIcon

/** On the Saved list, the one-tap way to take a post off it, without opening the post's menu. */
export function UnsaveButton({ postId }: { postId: string }) {
  const { t } = useT("home-feed")
  const save = useSavePost(postId)
  return (
    <IconButton
      icon={FilledBookmark}
      accessibilityLabel={t("post_card.unsave_a11y")}
      disabled={save.isPending}
      onPress={() => save.mutate(true)}
    />
  )
}
