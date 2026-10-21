import React from "react"
import { View, Pressable } from "react-native"
import {
  makeThemedStyles,
  useTheme,
  focusRingProps,
  webCursorPointer,
  webTransition,
  webHover,
} from "../theme"
import { Text, Icon, type LucideIcon } from "../typography"
import type { DateFieldRowProps, TimeFieldRowProps } from "./InlineDateTimePicker.types"
import { FORM_CONTROL_HEIGHT } from "./eventFormParts"

export interface DateTimeFieldRowProps {
  icon: LucideIcon
  value: string
  accessibilityLabel: string
  label?: string | undefined
  placeholder?: boolean
  /**
   * A web date or time input laid invisibly over the row: it owns focus and the accessible name, while the
   * row keeps showing the formatted value, since the browser's own field renders "mm/dd/yyyy".
   */
  nativeControl?: React.ReactNode
  trailing?: React.ReactNode
  suffix?: string | null
  error?: string | null
  spaced?: boolean
  /** The native control holds the focus: the row draws the field's focus border. */
  focused?: boolean
  onPress?: (() => void) | undefined
}

export function DateTimeFieldRow({
  icon,
  value,
  accessibilityLabel,
  label,
  placeholder = false,
  nativeControl,
  trailing,
  suffix,
  error,
  spaced = false,
  focused = false,
  onPress,
}: DateTimeFieldRowProps) {
  const styles = useStyles()
  const th = useTheme()

  const controlOwnsAccessibility = nativeControl !== undefined

  const body = (
    <>
      <Icon icon={icon} size="sm" color={th.colors.text3} />
      {label ? (
        <Text variant="captionStrong" numberOfLines={1} style={styles.fieldLabel}>
          {label}
        </Text>
      ) : null}
      <Text
        variant="body"
        numberOfLines={1}
        aria-hidden={controlOwnsAccessibility || undefined}
        style={[styles.fieldValue, placeholder ? styles.fieldPlaceholder : null]}
      >
        {value}
      </Text>
      {suffix ? (
        <Text variant="captionStrong" numberOfLines={1} style={styles.fieldSuffix}>
          {suffix}
        </Text>
      ) : null}
      {trailing}
      {nativeControl}
    </>
  )

  const rowAccessibility = controlOwnsAccessibility
    ? { focusable: false }
    : {
        accessibilityRole: "button" as const,
        accessibilityLabel,
        accessibilityValue: { text: value },
        ...focusRingProps,
      }

  return (
    <View style={spaced ? styles.blockSpaced : null}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          {...rowAccessibility}
          style={(state) => [
            styles.fieldRow,
            webCursorPointer,
            webTransition,
            webHover(state) ? styles.fieldRowHovered : null,
            focused ? styles.fieldRowFocused : null,
            error ? styles.fieldRowInvalid : null,
            state.pressed ? styles.pressed : null,
          ]}
        >
          {body}
        </Pressable>
      ) : (
        <View style={[styles.fieldRow, focused ? styles.fieldRowFocused : null, error ? styles.fieldRowInvalid : null]}>
          {body}
        </View>
      )}
      {error ? (
        <Text
          variant="footnote"
          numberOfLines={3}
          style={styles.errorText}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  )
}

/** The row chrome both seams' date and time rows hand to `DateTimeFieldRow` unchanged. */
export function fieldRowChrome(
  props: DateFieldRowProps | TimeFieldRowProps,
): Pick<
  DateTimeFieldRowProps,
  "value" | "placeholder" | "accessibilityLabel" | "label" | "suffix" | "error" | "spaced"
> {
  return {
    value: props.displayValue,
    placeholder: props.placeholder,
    accessibilityLabel: props.accessibilityLabel,
    label: props.label,
    suffix: "suffix" in props ? props.suffix : undefined,
    error: props.error,
    spaced: props.spaced,
  }
}

const useStyles = makeThemedStyles((t) => ({
  blockSpaced: {
    marginTop: t.space["2"],
  },
  // The shared TextField's box: a 1pt outline, 2pt action border while focused, danger when invalid.
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.outline,
    minHeight: FORM_CONTROL_HEIGHT,
    paddingHorizontal: t.space["4"],
  },
  fieldRowHovered: {
    backgroundColor: t.colors.fill,
  },
  fieldRowFocused: {
    borderWidth: 2,
    borderColor: t.colors.action,
    paddingHorizontal: t.space["4"] - 1,
  },
  fieldRowInvalid: {
    borderColor: t.colors.danger,
  },
  fieldLabel: {
    color: t.colors.text3,
  },
  fieldValue: {
    flex: 1,
    color: t.colors.text,
  },
  fieldPlaceholder: {
    color: t.colors.text3,
  },
  fieldSuffix: {
    color: t.colors.text3,
  },
  errorText: {
    marginTop: t.space["2"],
    color: t.colors.danger,
  },
  pressed: {
    opacity: 0.85,
  },
}))
