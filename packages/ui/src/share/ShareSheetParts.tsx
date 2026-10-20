import React from "react"
import { View, type StyleProp, type TextStyle, type ViewStyle } from "react-native"
import { makeThemedStyles, useTheme, webInputReset, inputFocusedStyle } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { Button } from "../primitives/Button"
import { TextInput } from "../primitives/TextInput"

export interface ShareNoteInputProps {
  value: string
  onChangeText: (next: string) => void
  maxLength: number
  editable: boolean
  focused: boolean
  onFocusedChange: (focused: boolean) => void
  style: StyleProp<TextStyle>
}

export function ShareNoteInput({
  value,
  onChangeText,
  maxLength,
  editable,
  focused,
  onFocusedChange,
  style,
}: ShareNoteInputProps) {
  const th = useTheme()
  const { t } = useT("share-post")
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      editable={editable}
      maxLength={maxLength}
      placeholder={t("note.placeholder")}
      placeholderTextColor={th.colors.text3}
      accessibilityLabel={t("note.a11y")}
      onFocus={() => onFocusedChange(true)}
      onBlur={() => onFocusedChange(false)}
      style={[webInputReset, style, focused ? inputFocusedStyle(th) : null]}
    />
  )
}

export interface ShareSignedOutProps {
  onSignIn: () => void
  style?: StyleProp<ViewStyle>
}

/**
 * Signed out, sending in a message is the one thing the sheet cannot do, so it is one line with its Sign in
 * beside it; sharing the link stays the sheet's main action.
 */
export function ShareSignedOut({ onSignIn, style }: ShareSignedOutProps) {
  const styles = useStyles()
  const { t } = useT("share-post")
  const { t: tCommon } = useT("common")
  return (
    <View style={[styles.signedOut, style]}>
      <Text variant="footnote" style={styles.signedOutText}>
        {t("signed_out.body")}
      </Text>
      <Button variant="secondary" size="compact" label={tCommon("sign_in")} onPress={onSignIn} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  signedOut: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  signedOutText: {
    flex: 1,
    minWidth: 0,
  },
}))
