import React from "react"
import { View } from "react-native"
import type { TFunction } from "i18next"
import { makeThemedStyles } from "../../theme"
import { ScreenHeader } from "../../shell/ScreenHeader"
import { Button } from "../../primitives/Button"
import type { PostComposerModel } from "../postComposerModel"
import { usePostComposerStyles } from "./postComposerStyles"

/**
 * The composer's toolbar is the shared detail header used as a form header: close at the start, the task
 * as the title, and the one primary action (Post) at the end where the thumb and eye expect to send.
 */
export function ComposerHeader({
  presentation,
  t,
  onClose,
  onSubmit,
  submitDisabled,
  posting,
}: {
  presentation: PostComposerModel
  t: TFunction
  onClose: () => void
  /** Absent when posting is impossible (a guest), so the header offers no action that cannot work. */
  onSubmit?: () => void
  submitDisabled: boolean
  posting: boolean
}) {
  const styles = usePostComposerStyles()
  const own = useStyles()
  return (
    <View style={styles.header}>
      <ScreenHeader
        title={presentation.title}
        leading="close"
        onBack={onClose}
        backLabel={t("close_a11y")}
        trailing={
          onSubmit ? (
            <Button
              label={presentation.submitLabel}
              onPress={onSubmit}
              size="compact"
              loading={posting}
              disabled={submitDisabled && !posting}
              style={own.submit}
            />
          ) : undefined
        }
      />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  // The header's trailing slot hangs icon buttons into the gutter; a labelled button keeps the gutter.
  submit: { marginRight: t.space["3"] },
}))
