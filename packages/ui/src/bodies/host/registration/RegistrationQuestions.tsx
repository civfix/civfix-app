import React, { useState } from "react"
import { View, Pressable } from "react-native"
import { TextInput } from "../../../primitives/TextInput"
import type { EventAnswerValue, EventQuestionDTO } from "@civfix/contract"
import { MAX_LONG_TEXT_ANSWER, MAX_SHORT_TEXT_ANSWER } from "@civfix/contract"
import {
  focusRingProps,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webInputReset,
  webTransition,
  inputFocusedStyle,
} from "../../../theme"
import { Text, Icon, iconMap } from "../../../typography"
import { useT } from "../../../i18n"
import type { AnswerMap } from "@civfix/contract/host"
import { toggleMultiSelect } from "./questionModel"
import { INPUT_MIN_HEIGHT } from "../hostLayout"

export interface RegistrationQuestionsProps {
  questions: readonly EventQuestionDTO[]
  answers: AnswerMap
  onChange: (questionId: string, value: EventAnswerValue) => void
  invalid?: ReadonlySet<string>
  disabled?: boolean
}

function CheckRow({
  label,
  checked,
  onToggle,
  disabled,
  a11yLabel,
}: {
  label: string
  checked: boolean
  onToggle: () => void
  disabled: boolean
  a11yLabel: string
}) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={disabled ? undefined : onToggle}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={a11yLabel}
      {...focusRingProps}
      style={(state) => [
        styles.checkRow,
        webTransition,
        webCursor(disabled),
        webHover(state) && !disabled ? styles.checkRowHovered : null,
      ]}
    >
      <View style={[styles.box, checked ? styles.boxChecked : null]}>
        {checked ? <Icon icon={iconMap.Check} size="sm" color={th.colors.onAction} /> : null}
      </View>
      <Text variant="body" style={styles.checkLabel}>{label}</Text>
    </Pressable>
  )
}

export function RegistrationQuestions({
  questions,
  answers,
  onChange,
  invalid,
  disabled = false,
}: RegistrationQuestionsProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-ticket")
  const [focusedId, setFocusedId] = useState<string | null>(null)

  if (questions.length === 0) return null

  return (
    <View style={styles.list}>
      {questions.map((question) => {
        const value = answers[question.id]
        const isInvalid = invalid?.has(question.id) ?? false
        const promptA11y = question.required
          ? t("questions.required_a11y", { prompt: question.prompt })
          : question.prompt
        return (
          <View key={question.id} style={styles.field}>
            {question.kind === "consent" ? null : (
              <Text variant="headline" style={styles.prompt}>
                {question.prompt}
                {question.required ? <Text style={styles.required}> *</Text> : null}
              </Text>
            )}
            {question.helpText ? <Text variant="caption" style={styles.help}>{question.helpText}</Text> : null}

            {question.kind === "short_text" || question.kind === "long_text" ? (
              <TextInput
                value={typeof value === "string" ? value : ""}
                onChangeText={(next) => onChange(question.id, next)}
                editable={!disabled}
                multiline={question.kind === "long_text"}
                maxLength={
                  question.kind === "long_text" ? MAX_LONG_TEXT_ANSWER : MAX_SHORT_TEXT_ANSWER
                }
                placeholder={t("questions.text_placeholder")}
                placeholderTextColor={th.colors.text3}
                accessibilityLabel={promptA11y}
                onFocus={() => setFocusedId(question.id)}
                onBlur={() => setFocusedId((prev) => (prev === question.id ? null : prev))}
                style={[
                  webInputReset,
                  styles.input,
                  question.kind === "long_text" ? styles.inputMultiline : null,
                  focusedId === question.id ? inputFocusedStyle(th) : null,
                  isInvalid ? styles.inputInvalid : null,
                ]}
              />
            ) : null}

            {question.kind === "single_select" ? (
              <View
                style={styles.options}
                accessibilityRole="radiogroup"
                accessibilityLabel={promptA11y}
              >
                {question.options.map((option) => {
                  const selected = value === option.value
                  return (
                    <Pressable
                      key={option.value}
                      onPress={disabled ? undefined : () => onChange(question.id, option.value)}
                      disabled={disabled}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected, disabled }}
                      accessibilityLabel={option.label}
                      {...focusRingProps}
                      style={(state) => [
                        styles.option,
                        webTransition,
                        webCursor(disabled),
                        selected ? styles.optionSelected : null,
                        webHover(state) && !disabled ? styles.optionHovered : null,
                      ]}
                    >
                      <Icon
                        icon={selected ? iconMap.CircleDot : iconMap.Circle}
                        size="sm"
                        color={selected ? th.colors.action : th.colors.text3}
                      />
                      <Text variant="body" style={styles.optionLabel}>{option.label}</Text>
                    </Pressable>
                  )
                })}
              </View>
            ) : null}

            {question.kind === "multi_select" ? (
              <View style={styles.options} role="group" accessibilityLabel={promptA11y}>
                {question.options.map((option) => (
                  <CheckRow
                    key={option.value}
                    label={option.label}
                    checked={Array.isArray(value) && value.includes(option.value)}
                    disabled={disabled}
                    a11yLabel={option.label}
                    onToggle={() => onChange(question.id, toggleMultiSelect(value, option.value))}
                  />
                ))}
              </View>
            ) : null}

            {question.kind === "checkbox" || question.kind === "consent" ? (
              <CheckRow
                label={question.kind === "consent" ? (question.consentText ?? question.prompt) : question.prompt}
                checked={value === true}
                disabled={disabled}
                a11yLabel={promptA11y}
                onToggle={() => onChange(question.id, value !== true)}
              />
            ) : null}

            {isInvalid ? (
              <Text variant="captionStrong" style={styles.error} accessibilityRole="alert">
                {t("questions.required_error")}
              </Text>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  list: {
    gap: t.space["4"],
  },
  field: {
    gap: t.space["2"],
  },
  prompt: {
    color: t.colors.text,
  },
  required: {
    color: t.colors.action,
  },
  help: {
    color: t.colors.text3,
  },
  input: {
    minHeight: INPUT_MIN_HEIGHT,
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
    borderRadius: t.radius.md,
    borderWidth: 1.5,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
    ...t.type.body,
    color: t.colors.text,
  },
  inputMultiline: {
    minHeight: 84,
    textAlignVertical: "top",
  },
  inputInvalid: {
    borderColor: t.colors.danger,
  },
  options: {
    gap: t.space["1"],
  },
  option: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["2"],
    borderRadius: t.radius.md,
  },
  optionSelected: {
    backgroundColor: t.colors.fill,
  },
  optionHovered: {
    backgroundColor: t.colors.fill,
  },
  optionLabel: {
    flex: 1,
    color: t.colors.text,
  },
  checkRow: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["2"],
    paddingVertical: t.space["1"],
    paddingHorizontal: t.space["2"],
    borderRadius: t.radius.md,
  },
  checkRowHovered: {
    backgroundColor: t.colors.fill,
  },
  box: {
    width: 20,
    height: 20,
    marginTop: t.space.hair,
    borderRadius: t.radius.xs,
    borderWidth: 1.5,
    borderColor: t.colors.outline,
    backgroundColor: t.colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    backgroundColor: t.colors.action,
    borderColor: t.colors.action,
  },
  checkLabel: {
    flex: 1,
    color: t.colors.text,
  },
  error: {
    color: t.colors.danger,
  },
}))
