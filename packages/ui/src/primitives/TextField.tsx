import React, { useId, useState } from "react"
import {
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import { TextInput } from "./TextInput"
import { makeThemedStyles, useTheme, webInputReset } from "../theme"
import { Text } from "../typography"

export interface TextFieldProps extends Omit<TextInputProps, "style"> {
  label?: string
  helper?: string
  multiline?: boolean
  containerStyle?: StyleProp<ViewStyle>
  /** Draws the danger outline; the host says why in a line under the field. */
  invalid?: boolean
  /** Fixed text before what is typed (a link's address up to the username), so the value's role is visible. */
  prefix?: string
}

export function TextField({
  label,
  helper,
  multiline = false,
  containerStyle,
  invalid = false,
  prefix,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const styles = useStyles()
  const t = useTheme()
  const [focused, setFocused] = useState(false)
  const labelId = useId()

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text variant="footnoteStrong" style={styles.label} nativeID={labelId}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.field,
          multiline ? styles.fieldMultiline : null,
          focused ? styles.fieldFocused : null,
          invalid ? styles.fieldInvalid : null,
          prefix ? styles.fieldPrefixed : null,
          rest.editable === false ? styles.fieldReadOnly : null,
        ]}
      >
        {prefix ? (
          <Text variant="body" color={t.colors.text3} style={styles.prefix} importantForAccessibility="no" accessibilityElementsHidden>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          {...rest}
          multiline={multiline}
          accessibilityLabelledBy={label ? labelId : undefined}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          accessibilityHint={rest.accessibilityHint ?? helper}
          placeholderTextColor={t.colors.text3}
          selectionColor={t.colors.action}
          onFocus={(e) => {
            setFocused(true)
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            onBlur?.(e)
          }}
          style={[styles.input, multiline ? styles.inputMultiline : null, prefix ? styles.inputPrefixed : null, webInputReset]}
        />
      </View>
      {helper ? (
        <Text variant="caption" style={styles.helper}>
          {helper}
        </Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  container: {
    width: "100%",
  },
  label: {
    marginBottom: t.space["2"],
    fontFamily: t.fontFamily.bodySemiBold,
    color: t.colors.text2,
  },
  field: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.md,
    // The outline, not the separator: the field has to be findable on a surface of the same fill (a sheet,
    // a dialog), and the separator is ~1.3:1 there in both schemes.
    borderWidth: 1,
    borderColor: t.colors.outline,
    paddingHorizontal: t.space["4"],
    minHeight: 48,
    justifyContent: "center",
  },
  fieldMultiline: {
    minHeight: 110,
    paddingVertical: t.space["3"],
  },
  fieldFocused: {
    borderColor: t.colors.action,
    borderWidth: 2,
  },
  fieldInvalid: {
    borderColor: t.colors.danger,
  },
  // Read-only (locked or saving): the value stays readable, the box steps back so it does not invite typing.
  fieldReadOnly: {
    backgroundColor: t.colors.fill,
    borderColor: t.colors.separator,
  },
  fieldPrefixed: {
    flexDirection: "row",
    alignItems: "center",
  },
  prefix: {
    flexShrink: 0,
  },
  inputPrefixed: {
    flex: 1,
    minWidth: 0,
  },
  input: {
    ...t.type.body,
    color: t.colors.text,
    paddingVertical: t.space["3"],
  },
  inputMultiline: {
    minHeight: 84,
    textAlignVertical: "top",
  },
  helper: {
    marginTop: t.space["2"],
  },
}))
