import React, { useCallback, useRef, useState } from "react"
import { useRouter, useLocalSearchParams } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { REVIEWER_OTP_CODE_MIN_LENGTH, REVIEWER_OTP_EMAIL } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "@/theme"
import {
  IosKeyboardAvoidingView,
  OTP_ATTEMPTS_START,
  PLAIN_SCROLL_HOST,
  SignInCodeStep,
  Text,
  makeKeyboardAwareScrollHost,
  otpAfterFailure,
  otpFailureOf,
  signInTitle,
  type OtpAttemptState,
  type SegmentedCodeInputHandle,
} from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { ScreenHeader } from "@/components/ui/ScreenHeader"
import { requestEmailOtp, verifyEmailOtp } from "@/auth/signIn"
import { friendlyError } from "@/lib/errors"
import { HOME_HREF, goHome } from "@/lib/goHome"
import { toResumeHref } from "@/lib/links"
import { DEFAULT_RESEND_COOLDOWN_SEC, canResend, parseResendAfterSec } from "@/lib/otpCooldown"
import { useResendCooldown } from "@/hooks/useResendCooldown"

const { ScrollView: OtpScrollView } = makeKeyboardAwareScrollHost(PLAIN_SCROLL_HOST)

export default function OtpScreen() {
  const { t } = useT("auth")
  const styles = useStyles()
  const th = useTheme()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ email?: string; next?: string; resendAfterSec?: string }>()
  const email = params.email ?? ""
  const next = toResumeHref(params.next) ?? HOME_HREF
  const reviewer = email.trim().toLowerCase() === REVIEWER_OTP_EMAIL

  const [code, setCode] = useState("")
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempts, setAttempts] = useState<OtpAttemptState>(OTP_ATTEMPTS_START)
  const { availableAt, cooldown, restart: restartCooldown } = useResendCooldown(
    parseResendAfterSec(params.resendAfterSec),
  )
  const codeRef = useRef<SegmentedCodeInputHandle>(null)

  const onVerify = useCallback(
    async (submitted: string) => {
      if (attempts.locked || verifying) return
      const submittedCode = reviewer ? submitted.trim() : submitted
      if (reviewer && submittedCode.length < REVIEWER_OTP_CODE_MIN_LENGTH) {
        setError(t("code.incomplete"))
        return
      }
      setError(null)
      setVerifying(true)
      try {
        await verifyEmailOtp({ email, code: submittedCode })
        goHome(router)
        if (next !== HOME_HREF) router.push(next)
      } catch (err) {
        const failure = otpFailureOf(err)
        const after = otpAfterFailure(attempts, failure)
        setAttempts(after)
        setError(failure === "other" ? friendlyError(t, err) : t("code.wrong"))
        setCode("")
        if (!after.locked) codeRef.current?.focus()
      } finally {
        setVerifying(false)
      }
    },
    [attempts, email, next, reviewer, router, t, verifying],
  )

  const onResend = useCallback(async () => {
    if (!canResend(availableAt, Date.now()) || resending) return
    setError(null)
    setResending(true)
    try {
      const resendAfter = await requestEmailOtp({ email })
      setAttempts(OTP_ATTEMPTS_START)
      setCode("")
      restartCooldown(resendAfter > 0 ? resendAfter : DEFAULT_RESEND_COOLDOWN_SEC)
      codeRef.current?.focus()
    } catch (err) {
      setError(friendlyError(t, err))
    } finally {
      setResending(false)
    }
  }, [availableAt, email, resending, restartCooldown, t])

  return (
    <IosKeyboardAvoidingView style={styles.root}>
      <ScreenHeader />
      <OtpScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + th.space["8"] }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="title1" accessibilityRole="header" style={styles.title}>
          {signInTitle(t, "code")}
        </Text>
        <SignInCodeStep
          email={email}
          code={code}
          onCodeChange={(value) => {
            setError(null)
            setCode(value)
          }}
          onVerify={(value) => void onVerify(value)}
          verifying={verifying}
          error={error}
          attempts={attempts}
          resendIn={cooldown}
          resending={resending}
          onResend={() => void onResend()}
          onChangeEmail={() => router.back()}
          reviewer={reviewer}
          codeRef={codeRef}
        />
      </OtpScrollView>
    </IosKeyboardAvoidingView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.bg },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  title: {
    marginBottom: t.space["3"],
  },
}))
