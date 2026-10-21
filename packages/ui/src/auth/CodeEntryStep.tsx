import React from "react"
import { View } from "react-native"
import { EMAIL_OTP_CODE_LENGTH, REVIEWER_OTP_CODE_MAX_LENGTH } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { Trans, useT } from "../i18n"
import { Button } from "../primitives/Button"
import { TextField } from "../primitives/TextField"
import { SegmentedCodeInput, type SegmentedCodeInputHandle } from "../primitives/SegmentedCodeInput"
import { ErrorLine } from "./ErrorLine"

export type CodeEntryChannel = "email" | "sms"

interface CodeEntryBaseProps {
  /** The address or formatted number the code went to. */
  contact: string
  channel?: CodeEntryChannel
  code: string
  onCodeChange: (code: string) => void
  /** A verify, or the custom commit, is in flight: the cells and links wait for it. */
  verifying: boolean
  /** Already localized; shown under the cells. */
  error?: string | null
  /** The code can no longer be tried, so the one action left is asking for a new one. */
  locked?: boolean
  /** Seconds until a new code may be requested; 0 when it may be requested now. */
  resendIn: number
  resending: boolean
  onResend: () => void
  /** Back to the step that took the address; omitted where the address is the account's own. */
  onChangeContact?: () => void
  /** Said right above the action, for a commit whose consequence needs restating where it is pressed. */
  note?: React.ReactNode
  /** The App Store review account signs in with a long access code instead of an emailed one. */
  reviewer?: boolean
  autoFocus?: boolean
  codeRef?: React.Ref<SegmentedCodeInputHandle>
}

interface VerifyCommit {
  /** Called from Verify code and when the last cell fills. */
  onVerify: (code: string) => void
  actions?: never
}

interface CustomCommit {
  /**
   * Replaces Verify code. Only an irreversible commit uses it (delete account's Cancel and Delete account),
   * and it never fires from the last cell filling, so the person always presses it.
   */
  actions: React.ReactNode
  onVerify?: never
}

export type CodeEntryStepProps = CodeEntryBaseProps & (VerifyCommit | CustomCommit)

/**
 * The one code step: where the code went and how long it lasts, the six cells, the error under them, one
 * full-width Verify code, and the resend line under it. Every surface that asks for an emailed or texted
 * code renders this, so asking for a code reads the same everywhere (DECISIONS: one code step).
 */
export function CodeEntryStep({
  contact,
  channel = "email",
  code,
  onCodeChange,
  verifying,
  error,
  locked = false,
  resendIn,
  resending,
  onResend,
  onChangeContact,
  note,
  reviewer = false,
  autoFocus = true,
  codeRef,
  onVerify,
  actions,
}: CodeEntryStepProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("auth")
  const complete = reviewer ? code.trim().length > 0 : code.length === EMAIL_OTP_CODE_LENGTH
  const resendLabel =
    resendIn > 0 ? t("code.resend_in", { count: resendIn }) : resending ? t("code.sending") : t("code.resend")
  const editable = !locked && !verifying
  const sentToKey = reviewer ? "code.reviewer_sent_to" : channel === "sms" ? "code.texted_to" : "code.sent_to"

  const commit = locked ? (
    <Button label={resendLabel} loading={resending} disabled={resendIn > 0} onPress={onResend} />
  ) : onVerify ? (
    <Button
      label={verifying ? t("code.verifying") : t("code.verify")}
      loading={verifying}
      disabled={!complete}
      onPress={() => onVerify(code)}
    />
  ) : (
    <View style={styles.actions}>{actions}</View>
  )

  return (
    <View style={styles.stack}>
      <Text variant="body" color={th.colors.text2}>
        <Trans
          t={t}
          i18nKey={sentToKey}
          values={{ email: contact, phone: contact }}
          components={{ b: <Text variant="headline" color={th.colors.text} /> }}
        />
      </Text>
      {reviewer ? (
        <TextField
          label={t("code.reviewer_label")}
          value={code}
          onChangeText={onCodeChange}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          maxLength={REVIEWER_OTP_CODE_MAX_LENGTH}
          returnKeyType="go"
          onSubmitEditing={onVerify ? () => onVerify(code) : undefined}
          editable={editable}
          autoFocus={autoFocus}
        />
      ) : (
        <SegmentedCodeInput
          ref={codeRef}
          value={code}
          onChangeText={onCodeChange}
          length={EMAIL_OTP_CODE_LENGTH}
          onComplete={onVerify}
          editable={editable}
          autoFocus={autoFocus}
        />
      )}
      {error ? <ErrorLine message={error} /> : null}
      {note}
      {commit}
      {!locked || onChangeContact ? (
        <View style={styles.secondaryRow}>
          {locked ? null : (
            <Button
              label={resendLabel}
              variant="tertiary"
              size="compact"
              disabled={resendIn > 0 || resending || verifying}
              onPress={onResend}
            />
          )}
          {onChangeContact ? (
            <Button
              label={channel === "sms" ? t("code.change_phone") : t("code.change_email")}
              variant="tertiary"
              size="compact"
              disabled={verifying}
              onPress={onChangeContact}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

/** Counts a server-given resend cooldown down to zero, a second at a time. */
export function useResendCountdown(): readonly [secondsLeft: number, start: (seconds: number) => void] {
  const [secondsLeft, setSecondsLeft] = React.useState(0)
  const counting = secondsLeft > 0
  React.useEffect(() => {
    if (!counting) return
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(timer)
  }, [counting])
  const start = React.useCallback((seconds: number) => setSecondsLeft(Math.max(0, Math.ceil(seconds))), [])
  return [secondsLeft, start] as const
}

const useStyles = makeThemedStyles((t) => ({
  stack: {
    gap: t.space["3"],
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: t.space["2"],
  },
  secondaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: t.space["2"],
  },
}))
