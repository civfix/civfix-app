"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { useT } from "@civfix/ui/i18n"

import { Button } from "@/components/ui/button"
import { useLogout } from "@/hooks/use-auth"
import { useSignOutRetryStore } from "@/store/sign-out-retry-store"
import { SESSION_ALERT_ATTR } from "@/styles/z-layers"

/**
 * A failed sign-out leaves the session cookie valid, so the user is still signed in. This stays on
 * screen (a toast would time out or be replaced by the next one) until they retry or dismiss it. It is
 * portaled to the body above every modal layer: the first-run gate offers a sign-out of its own, and a
 * notice under its scrim would leave that failure invisible.
 */
export function SignOutFailureNotice(): React.ReactElement | null {
  const { t } = useT("web-auth")
  const logout = useLogout()
  const failed = useSignOutRetryStore((s) => s.failed)
  const pending = useSignOutRetryStore((s) => s.pending)
  const dismiss = useSignOutRetryStore((s) => s.dismiss)
  const retryRef = React.useRef<HTMLButtonElement | null>(null)

  // The first-run gate traps Tab inside its own card, so a notice that only waited to be tabbed to
  // would be unreachable from the keyboard there. Take focus while shown and hand it back on dismiss.
  React.useEffect(() => {
    if (!failed) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    retryRef.current?.focus()
    return () => {
      if (previous?.isConnected) previous.focus()
    }
  }, [failed])

  if (!failed || typeof document === "undefined") return null

  return createPortal(
    <div
      role="alert"
      {...{ [SESSION_ALERT_ATTR]: "" }}
      className="fixed inset-x-0 bottom-token-4 z-session-alert mx-auto flex w-[min(420px,calc(100vw-32px))] flex-col gap-token-3 rounded-lg border border-separator bg-surface p-token-4 text-body text-text shadow-s1"
    >
      <p>{t("sign_out_failed.message")}</p>
      <div className="flex justify-end gap-token-2">
        <Button variant="secondary" size="sm" className="rounded-pill" onClick={dismiss}>
          {t("close")}
        </Button>
        <Button ref={retryRef} size="sm" className="rounded-pill" disabled={pending} onClick={() => void logout()}>
          {t("sign_out_failed.retry")}
        </Button>
      </div>
    </div>,
    document.body,
  )
}
