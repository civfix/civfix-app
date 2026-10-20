import React, { useCallback, useImperativeHandle, useRef, useState } from "react"
import { View, Pressable, Platform, type TextInput as RNTextInput } from "react-native"
import { TextInput } from "./TextInput"
import { makeThemedStyles, useTheme, webInputReset, focusRingProps } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"

export interface SegmentedCodeInputHandle {
  focus: () => void
}

export interface SegmentedCodeInputProps {
  value: string
  onChangeText: (next: string) => void
  length?: number
  onComplete?: (code: string) => void
  editable?: boolean
  autoFocus?: boolean
  ref?: React.Ref<SegmentedCodeInputHandle>
}

export function SegmentedCodeInput({
  value,
  onChangeText,
  length = 6,
  onComplete,
  editable = true,
  autoFocus = true,
  ref,
}: SegmentedCodeInputProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("common")
  const inputRef = useRef<RNTextInput>(null)
  const [focused, setFocused] = useState(false)

  const focus = useCallback(() => inputRef.current?.focus(), [])

  useImperativeHandle(ref, () => ({ focus }), [focus])

  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, length)
    onChangeText(digits)
    if (digits.length === length) onComplete?.(digits)
  }

  const cells = Array.from({ length }, (_, i) => i)
  const activeIndex = Math.min(value.length, length - 1)
  // On native this press target is the one accessible element and hides the typed digits; web reaches the
  // real input instead, and aria-valuetext is not allowed on a button there.
  const progress =
    Platform.OS === "web"
      ? undefined
      : { text: t("verification_code.progress", { count: value.length, total: length }) }

  return (
    <Pressable
      onPress={focus}
      accessibilityRole="button"
      accessibilityLabel={t("verification_code.label")}
      accessibilityHint={t("verification_code.hint")}
      accessibilityValue={progress}
      {...focusRingProps}
      style={styles.row}
    >
      {cells.map((i) => {
        const char = value[i] ?? ""
        const isActive = focused && i === activeIndex && editable
        return (
          <View
            key={i}
            style={[
              styles.cell,
              isActive ? styles.cellActive : null,
              editable ? null : styles.cellDisabled,
            ]}
          >
            <Text variant="title2" color={editable ? undefined : th.colors.text3} style={styles.cellText}>
              {char}
            </Text>
          </View>
        )
      })}

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={editable}
        autoFocus={autoFocus}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        caretHidden
        style={[styles.hiddenInput, webInputReset]}
        accessibilityLabel={t("verification_code.label")}
      />
    </Pressable>
  )
}

const CELL = 48

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: t.space["2"],
  },
  cell: {
    width: CELL,
    height: CELL + 8,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.outline,
    backgroundColor: t.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  cellActive: {
    borderColor: t.colors.action,
    borderWidth: 2,
    backgroundColor: t.colors.fill,
  },
  // Locked or verifying: the cells stay in place (the length is still shown) but read as inactive.
  cellDisabled: {
    borderColor: t.colors.separator,
    backgroundColor: t.colors.fill,
  },
  cellText: {
    fontFamily: t.fontFamily.mono,
  },
  hiddenInput: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },
}))
