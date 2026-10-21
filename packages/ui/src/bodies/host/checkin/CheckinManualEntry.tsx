import React from "react"
import { View } from "react-native"
import { Button, TextField } from "../../../primitives"
import { makeThemedStyles, useTheme } from "../../../theme"
import { Text } from "../../../typography"
import { useT } from "../../../i18n"
import { TICKET_TOKEN_MAX } from "@civfix/contract"
import { ticketCodeReady } from "@civfix/contract/host"

export interface ManualCodeEntryProps {
  code: string
  onChangeCode: (next: string) => void
  onSubmit: () => void
  busy: boolean
  focused: boolean
  onFocusChange: (focused: boolean) => void
  /** The reason the last code was refused, read under the field so the volunteer fixes it in place. */
  error?: string | null
  /** The camera is the desk's main way in; typing a code steps back to a secondary button. */
  secondary?: boolean
}

export function ManualCodeEntry({
  code,
  onChangeCode,
  onSubmit,
  busy,
  onFocusChange,
  error,
  secondary = false,
}: ManualCodeEntryProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-checkin")
  return (
    <View style={styles.manual}>
      <View style={styles.row}>
        <TextField
          containerStyle={styles.field}
          label={t("manual.label")}
          value={code}
          onChangeText={onChangeCode}
          editable={!busy}
          maxLength={TICKET_TOKEN_MAX}
          autoCapitalize="characters"
          autoCorrect={false}
          onSubmitEditing={onSubmit}
          onFocus={() => onFocusChange(true)}
          onBlur={() => onFocusChange(false)}
          invalid={!!error}
        />
        <Button
          variant={secondary ? "secondary" : "primary"}
          label={t("manual.submit")}
          onPress={onSubmit}
          loading={busy}
          disabled={busy || !ticketCodeReady(code)}
          style={styles.submit}
        />
      </View>
      {error ? (
        <Text variant="footnote" color={th.colors.danger} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  manual: {
    gap: t.space["2"],
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: t.space["2"],
  },
  field: {
    flex: 1,
    width: "auto",
    minWidth: 0,
  },
  submit: {
    flexShrink: 0,
  },
}))
