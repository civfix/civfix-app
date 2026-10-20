import React from "react"
import { View } from "react-native"
import { makeThemedStyles, MIN_TOUCH_TARGET, useTheme, webInputReset } from "../../theme"
import { Text } from "../../typography"
import { TextInput } from "../../primitives/TextInput"
import { useT } from "../../i18n"
import { counterVisible } from "./orgManageModel"

const MULTILINE_MIN_HEIGHT = 110
const FIELD_HEIGHT = 48

export interface OrgFieldProps {
  id: string
  value: string
  onChange: (next: string) => void
  label: string
  max: number
  editable: boolean
  focused: boolean
  onFocusChange: (id: string | null) => void
  error?: string | undefined
  hint?: string | undefined
  multiline?: boolean
  prefix?: string | undefined
  placeholder?: string | undefined
}

export function OrgField({
  id,
  value,
  onChange,
  label,
  max,
  editable,
  focused,
  onFocusChange,
  error,
  hint,
  multiline = false,
  prefix,
  placeholder,
}: OrgFieldProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-org")

  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text variant="footnoteStrong" style={styles.label}>{label}</Text>
        {counterVisible(value.length, max) ? (
          <Text variant="caption">{t("manage.counter", { used: value.length, max })}</Text>
        ) : null}
      </View>
      <View
        style={[
          styles.inputRow,
          multiline ? styles.inputRowMultiline : null,
          focused ? styles.inputRowFocused : null,
          error ? styles.inputInvalid : null,
        ]}
      >
        {prefix ? <Text variant="body" style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          value={value}
          onChangeText={(next) => onChange(next.slice(0, max))}
          editable={editable}
          maxLength={max}
          multiline={multiline}
          autoCapitalize={prefix ? "none" : "sentences"}
          autoCorrect={!prefix}
          accessibilityLabel={label}
          {...(placeholder ? { placeholder } : {})}
          placeholderTextColor={th.colors.text3}
          onFocus={() => onFocusChange(id)}
          onBlur={() => onFocusChange(null)}
          style={[webInputReset, styles.input, multiline ? styles.inputMultiline : null]}
        />
      </View>
      {error ? (
        <Text variant="captionStrong" style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption">{hint}</Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  field: {
    gap: t.space["1"],
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: t.space["2"],
  },
  label: {
    color: t.colors.text,
  },
  // The outline is the field: a social handle's "facebook.com/" prefix sits inside it, before the typed value
  // (DECISIONS form field outline: 1px outline, 2px action on focus, danger when invalid).
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: FIELD_HEIGHT,
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.outline,
    backgroundColor: t.colors.surface,
  },
  inputRowMultiline: {
    alignItems: "flex-start",
  },
  inputRowFocused: {
    borderWidth: 2,
    borderColor: t.colors.action,
    paddingHorizontal: t.space["3"] - 1,
  },
  prefix: {
    color: t.colors.text2,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: t.space["2"],
    ...t.type.body,
    color: t.colors.text,
  },
  inputMultiline: {
    minHeight: MULTILINE_MIN_HEIGHT,
    textAlignVertical: "top",
  },
  inputInvalid: {
    borderColor: t.colors.danger,
  },
  error: {
    color: t.colors.danger,
  },
}))
