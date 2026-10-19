import React from "react"
import { View } from "react-native"
import { EMAIL_OTP_CODE_LENGTH, REVIEWER_OTP_CODE_MAX_LENGTH } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { Trans, useT, type Translate } from "../i18n"
import { Button } from "../primitives/Button"
import { TextField } from "../primitives/TextField"
import { SegmentedCodeInput, type SegmentedCodeInputHandle } from "../primitives/SegmentedCodeInput"
import { KeyboardRevealGroup } from "../shell/keyboardRevealGroup"
import { AppleMark, GoogleMark } from "./ProviderMarks"
import { ErrorLine } from "./ErrorLine"
import { isPlausibleEmail, otpTriesLeft, type OtpAttemptState } from "./otpAttempts"

export type SignInStep = "choices" | "email" | "code"

export function signInTitle(t: Translate, step: SignInStep): string {
  return t(`auth:title.${step}`)
}

export type SignInProvider = "apple" | "google"

export interface SignInChoicesProps {
  /** Omitted when the provider is not configured for this host; the button is then not shown. */
  onApple?: () => void
  onGoogle?: () => void
  onEmail: () => void
  busy?: SignInProvider | null
  error?: string | null
}

/**
 * Apple leads as the one filled button because Apple's sign-in guidelines allow only its black (white in
 * dark mode) style, which is what the primary ink already is. Google and email are equal alternatives.
 */
export function SignInChoices({ onApple, onGoogle, onEmail, busy = null, error }: SignInChoicesProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("auth")
  const anyBusy = busy !== null
  return (
    <View style={styles.stack}>
      <Text variant="body" color={th.colors.text2} style={styles.purpose}>
        {t("choices.purpose")}
      </Text>
      {onApple ? (
        <Button
          label={t("choices.apple")}
          icon={AppleMark}
          loading={busy === "apple"}
          disabled={anyBusy && busy !== "apple"}
          onPress={onApple}
        />
      ) : null}
      {onGoogle ? (
        <Button
          label={t("choices.google")}
          variant="secondary"
          icon={GoogleMark}
          loading={busy === "google"}
          disabled={anyBusy && busy !== "google"}
          onPress={onGoogle}
        />
      ) : null}
      <Button label={t("choices.email")} variant="secondary" icon={iconMap.Mail} disabled={anyBusy} onPress={onEmail} />
      {error ? <ErrorLine message={error} /> : null}
      <Text variant="footnote" color={th.colors.text2} style={styles.trust}>
        {t("choices.trust")}
      </Text>
    </View>
  )
}

export interface SignInEmailStepProps {
  email: string
  onEmailChange: (email: string) => void
  onSubmit: () => void
  submitting: boolean
  error?: string | null
}

export function SignInEmailStep({ email, onEmailChange, onSubmit, submitting, error }: SignInEmailStepProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("auth")
  return (
    <KeyboardRevealGroup style={styles.stack}>
      <TextField
        label={t("email.label")}
        helper={t("email.helper")}
        placeholder={t("email.placeholder")}
        value={email}
        onChangeText={onEmailChange}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        inputMode="email"
        returnKeyType="go"
        autoFocus
        editable={!submitting}
        onSubmitEditing={onSubmit}
      />
      {error ? <ErrorLine message={error} /> : null}
      <Button label={t("email.send")} loading={submitting} disabled={!isPlausibleEmail(email)} onPress={onSubmit} />
    </KeyboardRevealGroup>
  )
}

export interface SignInCodeStepProps {
  email: string
  code: string
  onCodeChange: (code: string) => void
  onVerify: (code: string) => void
  verifying: boolean
  /** What the last attempt failed with, already localized; the tries left are appended here. */
  error?: string | null
  attempts: OtpAttemptState
  /** Seconds until a new code may be requested; 0 when it may be requested now. */
  resendIn: number
  resending: boolean
  onResend: () => void
  onChangeEmail: () => void
  /** The App Store review account signs in with a long access code instead of an emailed one. */
  reviewer?: boolean
  codeRef?: React.Ref<SegmentedCodeInputHandle>
}

export function SignInCodeStep({
  email,
  code,
  onCodeChange,
  onVerify,
  verifying,
  error,
  attempts,
  resendIn,
  resending,
  onResend,
  onChangeEmail,
  reviewer = false,
  codeRef,
}: SignInCodeStepProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("auth")
  const triesLeft = otpTriesLeft(attempts)
  const message = attempts.locked
    ? t("code.locked")
    : error
      ? attempts.attempts > 0
        ? `${error} ${t("code.tries_left", { count: triesLeft })}`
        : error
      : null
  const complete = reviewer ? code.trim().length > 0 : code.length === EMAIL_OTP_CODE_LENGTH
  const resendLabel =
    resendIn > 0 ? t("code.resend_in", { count: resendIn }) : resending ? t("code.sending") : t("code.resend")
  const editable = !attempts.locked && !verifying

  return (
    <View style={styles.stack}>
      <Text variant="body" color={th.colors.text2}>
        <Trans
          t={t}
          i18nKey={reviewer ? "code.reviewer_sent_to" : "code.sent_to"}
          values={{ email }}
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
          onSubmitEditing={() => onVerify(code)}
          editable={editable}
          autoFocus
        />
      ) : (
        <SegmentedCodeInput
          ref={codeRef}
          value={code}
          onChangeText={onCodeChange}
          length={EMAIL_OTP_CODE_LENGTH}
          onComplete={onVerify}
          editable={editable}
        />
      )}
      {message ? <ErrorLine message={message} /> : null}
      {attempts.locked ? (
        <Button label={resendLabel} loading={resending} disabled={resendIn > 0} onPress={onResend} />
      ) : (
        <Button
          label={verifying ? t("code.verifying") : t("code.verify")}
          loading={verifying}
          disabled={!complete}
          onPress={() => onVerify(code)}
        />
      )}
      <View style={styles.secondaryRow}>
        {attempts.locked ? null : (
          <Button
            label={resendLabel}
            variant="tertiary"
            size="compact"
            disabled={resendIn > 0 || resending || verifying}
            onPress={onResend}
          />
        )}
        <Button label={t("code.change_email")} variant="tertiary" size="compact" disabled={verifying} onPress={onChangeEmail} />
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  stack: {
    gap: t.space["3"],
  },
  purpose: {
    marginBottom: t.space["1"],
  },
  trust: {
    marginTop: t.space["1"],
  },
  secondaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: t.space["2"],
  },
}))
