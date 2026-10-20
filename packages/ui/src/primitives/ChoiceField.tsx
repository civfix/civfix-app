import React, { useId } from "react"
import { View, StyleSheet } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { RadioOptionRow } from "./RadioOptionRow"

export interface ChoiceFieldOption<K extends string> {
  key: K
  label: string
  sub?: string
  leading?: React.ReactNode
  disabled?: boolean
}

export interface ChoiceFieldProps<K extends string> {
  label: string
  options: readonly ChoiceFieldOption<K>[]
  value: K | null
  onChange: (next: K) => void
  helper?: string
  /** The rule under each row starts after this many points, so it lines up with the labels when rows lead with a mark. */
  dividerInset?: number
  disabled?: boolean
}

/**
 * A single choice inside a form, drawn as a field: the label above, an outlined box of `RadioOptionRow`s,
 * one helper line under it. It is the settings form's choice group (the organization on your profile), so
 * a host picking who hosts an event, or a role for an invite, meets the same control everywhere.
 */
export function ChoiceField<K extends string>({
  label,
  options,
  value,
  onChange,
  helper,
  dividerInset,
  disabled = false,
}: ChoiceFieldProps<K>) {
  const styles = useStyles()
  const labelId = useId()
  return (
    <View>
      <Text variant="footnoteStrong" style={styles.label} nativeID={labelId}>
        {label}
      </Text>
      <View style={styles.box} accessibilityRole="radiogroup" aria-labelledby={labelId}>
        {options.map((option, index) => (
          <React.Fragment key={option.key}>
            {index > 0 ? (
              <View style={[styles.divider, dividerInset !== undefined ? { marginLeft: dividerInset } : null]} />
            ) : null}
            <RadioOptionRow
              label={option.label}
              {...(option.sub ? { sub: option.sub } : {})}
              {...(option.leading ? { leading: option.leading } : {})}
              selected={value === option.key}
              pending={false}
              disabled={disabled || option.disabled === true}
              onPress={() => {
                if (value !== option.key) onChange(option.key)
              }}
            />
          </React.Fragment>
        ))}
      </View>
      {helper ? (
        <Text variant="footnote" style={styles.helper}>
          {helper}
        </Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  label: {
    color: t.colors.text2,
    marginBottom: t.space["2"],
  },
  box: {
    borderWidth: 1,
    borderColor: t.colors.outline,
    borderRadius: t.radius.md,
    overflow: "hidden",
    backgroundColor: t.colors.surface,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginLeft: t.space["4"],
  },
  helper: {
    color: t.colors.text2,
    marginTop: t.space["2"],
  },
}))
