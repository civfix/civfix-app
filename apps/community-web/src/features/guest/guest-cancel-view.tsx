"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"

import { ErrorCode, toAppError } from "@civfix/contract"
import { useT } from "@civfix/ui/i18n"


import { DetailShell } from "@/components/detail-shell"
import { PageButton } from "@/components/standalone/page-button"
import { PageState } from "@/components/standalone/page-state"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/error-messages"
import { replaceUrlInPlace } from "@/lib/replace-url"
import { readGuestManageToken } from "@/features/guest/guest-cancel-token"

type Phase = "confirm" | "cancelling" | "done" | "error"

export function GuestCancelView() {
  const { t } = useT("web-guest-cancel")
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = readGuestManageToken(searchParams.get("token"))

  const [phase, setPhase] = React.useState<Phase>("confirm")
  const [error, setError] = React.useState<CancelError | null>(null)
  const requestSeq = React.useRef(0)

  const goHome = React.useCallback(() => router.push("/"), [router])

  const cancelRsvp = React.useCallback(async () => {
    if (!token) return
    const seq = ++requestSeq.current
    setPhase("cancelling")
    setError(null)
    try {
      await api.guestRsvpCancel({ token })
      if (requestSeq.current !== seq) return
      setPhase("done")
      scrubTokenFromUrl()
    } catch (err) {
      if (requestSeq.current !== seq) return
      setError(cancelError(err, t))
      setPhase("error")
    }
  }, [token, t])

  if (!token && phase === "confirm") {
    return (
      <DetailShell>
        <PageState
          title={t("invalid.title")}
          body={t("invalid.body")}
          actions={<PageButton label={t("invalid.action")} variant="secondary" onPress={goHome} />}
        />
      </DetailShell>
    )
  }

  return (
    <DetailShell>
      {phase === "done" ? (
        <PageState
          title={t("done.title")}
          body={t("done.body")}
          live
          actions={<PageButton label={t("done.action")} onPress={goHome} />}
        />
      ) : phase === "error" ? (
        <PageState
          title={t("error.title")}
          body={error?.message ?? t("error.fallback")}
          live
          actions={
            error?.final ? (
              <PageButton label={t("invalid.action")} variant="secondary" onPress={goHome} />
            ) : (
              <PageButton label={t("error.retry")} variant="secondary" onPress={() => void cancelRsvp()} />
            )
          }
        />
      ) : (
        <PageState
          title={t("confirm.title")}
          body={t("confirm.body")}
          live
          actions={
            <>
              <PageButton label={t("confirm.keep")} variant="secondary" disabled={phase === "cancelling"} onPress={goHome} />
              <PageButton
                label={phase === "cancelling" ? t("cancelling") : t("confirm.cancel")}
                variant="destructive"
                loading={phase === "cancelling"}
                onPress={() => void cancelRsvp()}
              />
            </>
          }
        />
      )}
    </DetailShell>
  )
}

/**
 * Drop the manage token from the address bar once it has been spent. It is a bearer capability for this
 * RSVP, and leaving it in the URL keeps it in screenshots, shared links and session history. Runs AFTER
 * the success phase is set, and the invalid-link branch is gated on the confirm phase, so the scrubbed
 * query does not bounce the settled page back to "this link doesn't work".
 */
function scrubTokenFromUrl(): void {
  if (typeof window === "undefined") return
  replaceUrlInPlace(window.location.pathname)
}

interface CancelError {
  message: string
  /** The link itself is spent or wrong, so sending it again cannot work: offer a way out, not a retry. */
  final: boolean
}

function cancelError(err: unknown, t: (key: string) => string): CancelError {
  const { code } = toAppError(err)
  return {
    message: errorMessage(
      err,
      {
        NOT_FOUND: t("error.notFound"),
        VALIDATION: t("error.validation"),
        RATE_LIMITED: t("error.rateLimited"),
      },
      { fallback: t("error.network") },
    ),
    final: code === ErrorCode.NOT_FOUND || code === ErrorCode.VALIDATION,
  }
}
