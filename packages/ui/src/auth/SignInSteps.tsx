import React from "react"
import { View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { useT, type Translate } from "../i18n"
import { Button } from "../primitives/Button"
import { TextField } from "../primitives/TextField"
import type { SegmentedCodeInputHandle } from "../primitives/SegmentedCodeInput"
import { KeyboardRevealGroup } from "../shell/keyboardRevealGroup"
import { AppleMark, GoogleMark } from "./ProviderMarks"
import { ErrorLine } from "./ErrorLine"
import { CodeEntryStep } from "./CodeEntryStep"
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
  /** The server refused the request for sending too often; the button waits out the minute the copy names. */
  rateLimited?: boolean
}

/** "Wait a minute" in the rate-limit copy, counted on the button so the next tap is one that can work. */
export const EMAIL_RATE_LIMIT_WAIT_SECONDS = 60

export function SignInEmailStep({ email, onEmailChange, onSubmit, submitting, error, rateLimited = false }: SignInEmailStepProps) {
  const styles = useStyles()
  const { t } = useT("auth")
  const [wait, setWait] = React.useState(0)
  React.useEffect(() => {
    if (rateLimited) setWait(EMAIL_RATE_LIMIT_WAIT_SECONDS)
  }, [rateLimited])
  const waiting = wait > 0
  React.useEffect(() => {
    if (!waiting) return
    const timer = setInterval(() => setWait((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(timer)
  }, [waiting])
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
      <Button
        label={waiting ? t("email.send_in", { count: wait }) : t("email.send")}
        loading={submitting}
        disabled={waiting || !isPlausibleEmail(email)}
        onPress={onSubmit}
      />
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
  const { t } = useT("auth")
  const triesLeft = otpTriesLeft(attempts)
  const message = attempts.locked
    ? t("code.locked")
    : error
      ? attempts.attempts > 0
        ? `${error} ${t("code.tries_left", { count: triesLeft })}`
        : error
      : null

  return (
    <CodeEntryStep
      contact={email}
      code={code}
      onCodeChange={onCodeChange}
      onVerify={onVerify}
      verifying={verifying}
      error={message}
      locked={attempts.locked}
      resendIn={resendIn}
      resending={resending}
      onResend={onResend}
      onChangeContact={onChangeEmail}
      reviewer={reviewer}
      codeRef={codeRef}
    />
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
}))
