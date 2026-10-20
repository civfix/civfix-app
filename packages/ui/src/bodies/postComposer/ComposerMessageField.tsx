import React from "react"
import { View, useWindowDimensions } from "react-native"
import type { TFunction } from "i18next"
import { POST_BODY_MAX } from "@civfix/contract"
import { TextInput } from "../../primitives/TextInput"
import { MIN_TOUCH_TARGET, useTheme, webInputReset } from "../../theme"
import { MentionAutocomplete } from "../../primitives"
import type { MentionCandidate } from "../../primitives"
import { ComposerThumbs } from "../../primitives/ComposerThumbs"
import { useAutoGrowInput } from "../../primitives/useAutoGrowInput"
import { usePostComposerStyles } from "./postComposerStyles"

/** Room to start writing on an empty post; with an attachment the field starts at a touch target's height. */
const FIELD_MIN_EMPTY = 96
const FIELD_MIN_ATTACHED = MIN_TOUCH_TARGET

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
  compact,
}: {
  t: TFunction
  body: string
  placeholder: string
  draftHidden: boolean
  onChangeBody: (body: string) => void
  onMention: (candidate: MentionCandidate, nextDraft: string) => void
  thumbs: React.ComponentProps<typeof ComposerThumbs>["attachments"]
  onRemoveMedia: (id: string) => void
  /** Something is attached under the words, so the field starts at its text instead of holding open room. */
  compact: boolean
}) {
  const styles = usePostComposerStyles()
  const th = useTheme()
  const { height: windowHeight } = useWindowDimensions()
  const inputMaxHeight = Math.round(windowHeight * INPUT_MAX_WINDOW_SHARE)
  const grow = useAutoGrowInput(body, compact ? FIELD_MIN_ATTACHED : FIELD_MIN_EMPTY, inputMaxHeight)
  return (
    <View style={styles.messageSection}>
      <TextInput
        ref={grow.ref}
        onContentSizeChange={grow.onContentSizeChange}
        accessibilityLabel={t("input_a11y")}
        value={body}
        onChangeText={onChangeBody}
        editable={!draftHidden}
        placeholder={placeholder}
        placeholderTextColor={th.colors.text3}
        multiline
        maxLength={POST_BODY_MAX}
        autoFocus
        style={[webInputReset, styles.input, { height: grow.height, maxHeight: inputMaxHeight }]}
      />
      <MentionAutocomplete draft={body} onSelect={onMention} />
      <ComposerThumbs attachments={thumbs} onRemove={onRemoveMedia} size="preview" />
    </View>
  )
}
