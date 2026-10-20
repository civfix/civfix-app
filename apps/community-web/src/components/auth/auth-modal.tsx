"use client"

import * as React from "react"

import {
  ModalCardSheet,
  OTP_ATTEMPTS_START,
  SignInChoices,
  SignInCodeStep,
  SignInEmailStep,
  otpAfterFailure,
  otpFailureOf,
  signInTitle,
  type OtpAttemptState,
  type SegmentedCodeInputHandle,
  type SignInStep,
} from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { ErrorCode, toAppError } from "@civfix/contract"

import { api, API_BASE_URL } from "@/lib/api"
import { errorMessage } from "@/lib/error-messages"
import { oauthRedirectTarget } from "@/lib/oauth-return"
import { useRefreshSession } from "@/hooks/use-auth"
import { useAuthStore } from "@/store/auth-store"
import { useUiStore } from "@/store/ui-store"

/**
 * The return target is the current origin, or a same-origin console path allowlisted by oauthReturnPath
 * (such as an org invite waiting to be accepted). Apple is offered only when the server has a Sign in
 * with Apple web Services ID configured.
 */
function startOAuth(provider: "google" | "apple", returnPath?: string | null) {
  const origin = typeof window !== "undefined" ? window.location.origin : ""
  const redirect = oauthRedirectTarget(origin, returnPath)
  const url = `${API_BASE_URL}/auth/${provider}/start?redirect=${encodeURIComponent(redirect)}`
  window.location.assign(url)
}

export interface AuthModalProps {
  /**
   * Same-origin console path the OAuth providers should land on instead of the site root. Anything
   * outside `/manage/` is ignored (see oauthReturnPath). Email OTP never leaves the page, so it needs
   * no such hint.
   */
  oauthReturnPath?: string | null
}

/** The shared sign-in steps from @civfix/ui in the shared sheet: a bottom sheet on a phone, a dialog on desktop. */
export function AuthModal({ oauthReturnPath = null }: AuthModalProps = {}) {
  const { t } = useT("auth")
  const open = useUiStore((s) => s.authModalOpen)
  const setOpen = useUiStore((s) => s.setAuthModalOpen)
  const refreshSession = useRefreshSession()
  const setSession = useAuthStore((s) => s.setSession)
  const enabledProviders = useAuthStore((s) => s.enabledProviders)

  const [step, setStep] = React.useState<SignInStep>("choices")
  const [email, setEmail] = React.useState("")
  const [code, setCode] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)
  const [resending, setResending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [rateLimited, setRateLimited] = React.useState(false)
  const [resendAfter, setResendAfter] = React.useState(0)
  const [attempts, setAttempts] = React.useState<OtpAttemptState>(OTP_ATTEMPTS_START)
  const codeRef = React.useRef<SegmentedCodeInputHandle>(null)

  React.useEffect(() => {
    if (open) return
    setStep("choices")
    setEmail("")
    setCode("")
    setError(null)
    setSubmitting(false)
    setResending(false)
    setResendAfter(0)
    setAttempts(OTP_ATTEMPTS_START)
  }, [open])

  React.useEffect(() => {
    if (resendAfter <= 0) return
    const timer = setInterval(() => setResendAfter((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(timer)
  }, [resendAfter])

  const close = React.useCallback(() => setOpen(false), [setOpen])

  const requestCode = async () => {
    const resend = step === "code"
    const setBusy = resend ? setResending : setSubmitting
    setError(null)
    setRateLimited(false)
    setBusy(true)
    try {
      const res = await api.otpRequest({ email: email.trim() })
      setResendAfter(res.resendAfterSec)
      setCode("")
      setAttempts(OTP_ATTEMPTS_START)
      setStep("code")
    } catch (err) {
      setError(errorMessage(err, { RATE_LIMITED: t("errors.rate_limited") }))
      setRateLimited(toAppError(err).code === ErrorCode.RATE_LIMITED)
    } finally {
      setBusy(false)
    }
  }

  const verifyCode = async (complete: string) => {
    if (submitting || attempts.locked) return
    setError(null)
    setSubmitting(true)
    try {
      // Capture the CSRF token from the verify response so the very next mutation can echo it: the
      // /auth/session refresh below may not re-issue the token.
      const res = await api.otpVerify({ email: email.trim(), code: complete })
      setSession({
        user: res.user,
        csrfToken: res.csrfToken,
        guestSmsEnabled: res.guestSmsEnabled,
      })
      await refreshSession()
      setOpen(false)
    } catch (err) {
      const failure = otpFailureOf(err)
      setAttempts((prev) => otpAfterFailure(prev, failure))
      setError(failure === "other" ? errorMessage(err) : t("code.wrong"))
      setCode("")
    } finally {
      setSubmitting(false)
    }
  }

  // The cells are not editable while a verify is in flight, so focus can only return after it settles.
  React.useEffect(() => {
    if (step === "code" && !submitting && attempts.attempts > 0 && !attempts.locked) codeRef.current?.focus()
  }, [step, submitting, attempts])

  // Once loaded, providers always include "email", so an empty list means the session check has not
  // answered yet; Google shows optimistically during that window.
  const providersKnown = enabledProviders.length > 0
  const showGoogle = providersKnown ? enabledProviders.includes("google") : true
  // Apple waits for confirmation: most deployments lack a web Services ID, and a button that flashes in
  // then vanishes is worse than one that appears a beat late.
  const showApple = providersKnown ? enabledProviders.includes("apple") : false

  const goBack =
    step === "choices"
      ? undefined
      : () => {
          setError(null)
          setStep(step === "code" ? "email" : "choices")
        }

  return (
    <ModalCardSheet
      visible={open}
      onClose={close}
      title={signInTitle(t, step)}
      dismissLabel={t("close")}
      onBack={goBack}
      backLabel={t("back")}
      closeButton
      dialogAnchor="top"
      actions={null}
    >
      {step === "choices" ? (
        <SignInChoices
          onApple={showApple ? () => startOAuth("apple", oauthReturnPath) : undefined}
          onGoogle={showGoogle ? () => startOAuth("google", oauthReturnPath) : undefined}
          onEmail={() => {
            setError(null)
            setStep("email")
          }}
        />
      ) : step === "email" ? (
        <SignInEmailStep
          email={email}
          onEmailChange={setEmail}
          onSubmit={() => void requestCode()}
          submitting={submitting}
          error={error}
          rateLimited={rateLimited}
        />
      ) : (
        <SignInCodeStep
          email={email.trim()}
          code={code}
          onCodeChange={(next) => {
            setError(null)
            setCode(next)
          }}
          onVerify={(complete) => void verifyCode(complete)}
          verifying={submitting}
          error={error}
          attempts={attempts}
          resendIn={resendAfter}
          resending={resending}
          onResend={() => void requestCode()}
          onChangeEmail={() => {
            setError(null)
            setStep("email")
          }}
          codeRef={codeRef}
        />
      )}
    </ModalCardSheet>
  )
}
