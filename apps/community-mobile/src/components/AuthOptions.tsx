import React, { useCallback, useState } from "react"
import { Platform } from "react-native"
import { useRouter, useLocalSearchParams, usePathname } from "expo-router"
import * as AppleAuthentication from "expo-apple-authentication"
import {
  GoogleSignin,
  isSuccessResponse,
  isErrorWithCode,
  statusCodes,
} from "@react-native-google-signin/google-signin"
import { ErrorCode, toAppError, type OAuthProvider } from "@civfix/contract"
import {
  SignInChoices,
  SignInEmailStep,
  isPlausibleEmail,
  type SignInProvider,
} from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { signInWithApple, signInWithGoogle, requestEmailOtp } from "@/auth/signIn"
import { friendlyError, oauthError } from "@/lib/errors"
import { HOME_HREF } from "@/lib/goHome"
import { shouldReplaceOnSignIn } from "@/lib/authResume"
import { toResumeHref } from "@/lib/links"
import { GOOGLE_WEB_CLIENT_ID, GOOGLE_IOS_CLIENT_ID } from "@/config"

type Busy = SignInProvider | "email" | null

function isAppleCancel(err: unknown): boolean {
  return (
    !!err &&
    typeof err === "object" &&
    "code" in err &&
    (err as { code?: string }).code === "ERR_REQUEST_CANCELED"
  )
}

function isGoogleCancel(err: unknown): boolean {
  return isErrorWithCode(err) && err.code === statusCodes.SIGN_IN_CANCELLED
}

/** The choices and email steps of sign-in; the code step is its own route, `auth/otp`. */
export function AuthOptions({
  step,
  onStepChange,
  enabled,
  onHandoff,
  next: nextProp,
}: {
  step: "choices" | "email"
  onStepChange: (step: "choices" | "email") => void
  enabled: readonly OAuthProvider[]
  onHandoff?: () => void
  next?: string
}) {
  const { t } = useT("auth")
  const router = useRouter()
  const pathname = usePathname()
  const params = useLocalSearchParams<{ next?: string }>()
  const next = toResumeHref(nextProp ?? params.next) ?? HOME_HREF

  const [email, setEmail] = useState("")
  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)
  const [rateLimited, setRateLimited] = useState(false)

  const goNext = useCallback(() => {
    if (!shouldReplaceOnSignIn(pathname, next)) return
    router.replace(next)
  }, [router, next, pathname])

  const runProviderSignIn = useCallback(
    async (
      provider: Exclude<Busy, "email" | null>,
      label: "Apple" | "Google",
      signIn: () => Promise<boolean>,
      isCancel: (err: unknown) => boolean,
    ) => {
      setError(null)
      setBusy(provider)
      try {
        if (await signIn()) goNext()
      } catch (err) {
        if (!isCancel(err)) setError(oauthError(t, label, err))
      } finally {
        setBusy(null)
      }
    },
    [goNext, t],
  )

  const onApple = useCallback(
    () =>
      runProviderSignIn(
        "apple",
        "Apple",
        async () => {
          const credential = await AppleAuthentication.signInAsync({
            requestedScopes: [
              AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
              AppleAuthentication.AppleAuthenticationScope.EMAIL,
            ],
          })
          if (!credential.identityToken) {
            throw new Error("Apple did not return an identity token.")
          }
          const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
            .filter(Boolean)
            .join(" ")
          await signInWithApple({
            identityToken: credential.identityToken,
            ...(fullName ? { fullName } : {}),
          })
          return true
        },
        isAppleCancel,
      ),
    [runProviderSignIn],
  )

  const onGoogle = useCallback(
    () =>
      runProviderSignIn(
        "google",
        "Google",
        async () => {
          GoogleSignin.configure({
            ...(GOOGLE_WEB_CLIENT_ID ? { webClientId: GOOGLE_WEB_CLIENT_ID } : {}),
            ...(Platform.OS === "ios" && GOOGLE_IOS_CLIENT_ID
              ? { iosClientId: GOOGLE_IOS_CLIENT_ID }
              : {}),
          })
          await GoogleSignin.hasPlayServices()
          const response = await GoogleSignin.signIn()
          if (!isSuccessResponse(response)) return false
          const idToken = response.data.idToken
          if (!idToken) {
            throw new Error("Google did not return an id token.")
          }
          await signInWithGoogle({ idToken })
          return true
        },
        isGoogleCancel,
      ),
    [runProviderSignIn],
  )

  const onEmail = useCallback(async () => {
    setError(null)
    setRateLimited(false)
    const trimmed = email.trim().toLowerCase()
    if (!isPlausibleEmail(trimmed)) {
      setError(t("email.invalid"))
      return
    }
    setBusy("email")
    try {
      const resendAfterSec = await requestEmailOtp({ email: trimmed })
      onHandoff?.()
      router.push({
        pathname: "/auth/otp",
        params: { email: trimmed, next: String(next), resendAfterSec: String(resendAfterSec) },
      })
    } catch (err) {
      setError(friendlyError(t, err))
      setRateLimited(toAppError(err).code === ErrorCode.RATE_LIMITED)
    } finally {
      setBusy(null)
    }
  }, [email, router, next, onHandoff, t])

  const showApple = enabled.includes("apple") && Platform.OS === "ios"
  const showGoogle = enabled.includes("google") && !!GOOGLE_WEB_CLIENT_ID

  if (step === "email") {
    return (
      <SignInEmailStep
        email={email}
        onEmailChange={(value) => {
          setError(null)
          setEmail(value)
        }}
        onSubmit={() => void onEmail()}
        submitting={busy === "email"}
        error={error}
        rateLimited={rateLimited}
      />
    )
  }

  return (
    <SignInChoices
      onApple={showApple ? () => void onApple() : undefined}
      onGoogle={showGoogle ? () => void onGoogle() : undefined}
      onEmail={() => {
        setError(null)
        onStepChange("email")
      }}
      busy={busy === "apple" || busy === "google" ? busy : null}
      error={error}
    />
  )
}
