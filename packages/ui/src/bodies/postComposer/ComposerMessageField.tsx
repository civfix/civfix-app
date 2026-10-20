import React from "react"
import { View, useWindowDimensions } from "react-native"
import type { TFunction } from "i18next"
import { POST_BODY_MAX } from "@civfix/contract"
import { TextInput } from "../../primitives/TextInput"
import { useTheme, webInputReset } from "../../theme"
import { MentionAutocomplete } from "../../primitives"
import type { MentionCandidate } from "../../primitives"
import { ComposerThumbs } from "../../primitives/ComposerThumbs"
import { usePostComposerStyles } from "./postComposerStyles"

/** The body grows with its text up to this share of the window, then scrolls inside itself. */
const INPUT_MAX_WINDOW_SHARE = 0.4

/**
 * The post's words, written where they will appear: plain text on the page under the byline, with no box
 * around it, then the photos being added. The field is the screen's one focus, so it needs no frame.
 */
export function ComposerMessageField({
  t,
  body,
  placeholder,
  draftHidden,
  onChangeBody,
  onMention,
  thumbs,
  onRemoveMedia,
}: {
  t: TFunction
  body: string
  placeholder: string
  draftHidden: boolean
  onChangeBody: (body: string) => void
  onMention: (candidate: MentionCandidate, nextDraft: string) => void
  thumbs: React.ComponentProps<typeof ComposerThumbs>["attachments"]
  onRemoveMedia: (id: string) => void
}) {
  const styles = usePostComposerStyles()
  const th = useTheme()
  const { height: windowHeight } = useWindowDimensions()
  const inputMaxHeight = Math.round(windowHeight * INPUT_MAX_WINDOW_SHARE)
  return (
    <View style={styles.messageSection}>
      <TextInput
        accessibilityLabel={t("input_a11y")}
        value={body}
        onChangeText={onChangeBody}
        editable={!draftHidden}
        placeholder={placeholder}
        placeholderTextColor={th.colors.text3}
        multiline
        maxLength={POST_BODY_MAX}
        autoFocus
        style={[webInputReset, styles.input, { maxHeight: inputMaxHeight }]}
      />
      <MentionAutocomplete draft={body} onSelect={onMention} />
      <ComposerThumbs attachments={thumbs} onRemove={onRemoveMedia} size="preview" />
    </View>
  )
}
