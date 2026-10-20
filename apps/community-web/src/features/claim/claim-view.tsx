"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ErrorCode, type ReportDTO, toAppError } from "@civfix/contract"

import { useT } from "@civfix/ui/i18n"

import { DetailShell } from "@/components/detail-shell"
import { PageState } from "@/components/standalone/page-state"
import { ReportRowView, reportKindLabelKey, reportThumbUrl } from "@civfix/ui"
import { PageButton } from "@/components/standalone/page-button"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/error-messages"
import { replaceUrlInPlace } from "@/lib/replace-url"
import { useIsAuthenticated } from "@/hooks/use-auth"
import { useUiStore } from "@/store/ui-store"
import { readClaimHandoff, clearClaimHandoff, saveClaimHandoff } from "@/store/claim-handoff"
import { createClaimGate, runGuardedClaim, type ClaimGate } from "@/features/claim/claim-run"

type Phase = "intro" | "claiming" | "done" | "error"

/** A ref, so the one gate per mounted page survives every re-render. */
function useClaimGate(): ClaimGate {
  const ref = React.useRef<ClaimGate | null>(null)
  if (ref.current === null) ref.current = createClaimGate()
  return ref.current
}

/**
 * Links an anonymously submitted report to the signed-in account. The claim code comes from the `code`
 * query param, then the localStorage handoff saved at submit time, then POST /claim/nudge (the server's
 * pending claim when the code is cookie-bound).
 */
export function ClaimView() {
  const { t } = useT("web-claims")
  const router = useRouter()
  const searchParams = useSearchParams()
  const isAuthenticated = useIsAuthenticated()
  const openAuthModal = useUiStore((s) => s.openAuthModal)

  const queryCode = searchParams.get("code")?.trim() || null
  const queryReport = searchParams.get("report")?.trim() || null

  const [claimCode, setClaimCode] = React.useState<string | null>(queryCode)
  const [phase, setPhase] = React.useState<Phase>("intro")
  const [report, setReport] = React.useState<ReportDTO | null>(null)
  const [error, setError] = React.useState<ClaimError | null>(null)
  const [nudgeFailed, setNudgeFailed] = React.useState(false)
  const [nudgeAttempt, setNudgeAttempt] = React.useState(0)
  const claimAttempted = React.useRef(false)
  const claimGate = useClaimGate()

  // The state above only seeds the first ?code=, and a notification can navigate in with a different
  // one. Re-arm the auto-claim and abandon the old code's in-flight claim, which would otherwise resolve
  // into this reset, force phase "done" and keep the new code from ever being attempted.
  React.useEffect(() => {
    if (queryCode && queryCode !== claimCode) {
      claimGate.abandon()
      setClaimCode(queryCode)
      claimAttempted.current = false
      setPhase("intro")
    }
  }, [queryCode, claimCode, claimGate])

  React.useEffect(() => {
    if (claimCode) {
      // A code from the URL is about to be scrubbed from the address bar, so the handoff is the only copy
      // a reload or a sign-in round trip can read back.
      if (claimCode === queryCode) {
        const saved = readClaimHandoff()
        const reportId = queryReport ?? (saved?.claimCode === claimCode ? saved.reportId : null)
        saveClaimHandoff({ reportId, claimCode })
      }
      return
    }
    const handoff = readClaimHandoff()
    if (handoff) {
      setClaimCode(handoff.claimCode)
      return
    }
    let cancelled = false
    api
      .claimNudge({})
      .then((res) => {
        if (cancelled) return
        setClaimCode(res.claimCode)
        saveClaimHandoff({ reportId: res.reportId, claimCode: res.claimCode })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        // NOT_FOUND is the server's "no pending claim" answer and leaves the "nothing to claim" state;
        // anything else (offline, 5xx, rate limit) is unknown, so offer a retry instead.
        if (toAppError(err).code !== ErrorCode.NOT_FOUND) setNudgeFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [claimCode, queryCode, queryReport, nudgeAttempt])

  // Runs after the effects above have taken the code into state and the handoff, which is what a reload
  // of the cleaned-up address reads.
  React.useEffect(() => {
    if (queryCode || queryReport) scrubClaimParamsFromUrl()
  }, [queryCode, queryReport])

  const runClaim = React.useCallback(async () => {
    if (!claimCode) return
    await runGuardedClaim({
      claimCode,
      gate: claimGate,
      claim: (code) => api.claimReport({ claimCode: code }),
      onStart: () => {
        setPhase("claiming")
        setError(null)
      },
      onClaimed: (_res, code) => {
        // Runs even if a newer ?code= superseded this attempt: the report IS linked, so its handoff is
        // spent. Scoped to the code we claimed so we never wipe a newer code's fresh handoff.
        if (readClaimHandoff()?.claimCode === code) clearClaimHandoff()
      },
      onSuccess: (res) => {
        setReport(res.report)
        setPhase("done")
      },
      onError: (err) => {
        setError(claimError(err, t))
        setPhase("error")
      },
    })
  }, [claimCode, claimGate, t])

  React.useEffect(() => {
    if (isAuthenticated && claimCode && !claimAttempted.current && phase === "intro") {
      claimAttempted.current = true
      void runClaim()
    }
  }, [isAuthenticated, claimCode, phase, runClaim])

  return (
    <DetailShell>
      {phase === "done" && report ? (
        <ClaimedReport report={report} />
      ) : phase === "claiming" ? (
        <ClaimingState />
      ) : phase === "error" ? (
        <ErrorState
          message={error?.message ?? t("error.generic")}
          onYourReports={error?.final ? () => router.push("/reports") : undefined}
          onRetry={() => {
            claimAttempted.current = false
            setPhase("intro")
            if (isAuthenticated) {
              claimAttempted.current = true
              void runClaim()
            } else {
              openAuthModal()
            }
          }}
        />
      ) : nudgeFailed && !claimCode ? (
        <ErrorState
          title={t("lookup_failed.title")}
          message={t("lookup_failed.body")}
          onRetry={() => {
            setNudgeFailed(false)
            setNudgeAttempt((n) => n + 1)
          }}
        />
      ) : (
        <Intro
          hasCode={Boolean(claimCode)}
          isAuthenticated={isAuthenticated}
          onSignIn={openAuthModal}
          onBrowse={() => router.push("/")}
        />
      )}
    </DetailShell>
  )
}

/**
 * The claim code is a bearer capability: whoever holds it can link the report into their account. Keep
 * it out of the address bar (screenshots, shared links, session history) once the page has captured it.
 */
function scrubClaimParamsFromUrl(): void {
  if (typeof window === "undefined") return
  const params = new URLSearchParams(window.location.search)
  params.delete("code")
  params.delete("report")
  const search = params.toString()
  const url = `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`
  replaceUrlInPlace(url)
}

function Intro({
  hasCode,
  isAuthenticated,
  onSignIn,
  onBrowse,
}: {
  hasCode: boolean
  isAuthenticated: boolean
  onSignIn: () => void
  onBrowse: () => void
}) {
  const { t } = useT("web-claims")
  if (!hasCode) {
    return (
      <PageState
        title={t("empty.title")}
        body={t("empty.body")}
        actions={<PageButton label={t("empty.action")} variant="secondary" onPress={onBrowse} />}
      />
    )
  }
  return (
    <PageState
      title={t("intro.title")}
      body={t("intro.body")}
      live
      actions={
        isAuthenticated ? (
          <p className="text-body text-text-2">{t("linking")}</p>
        ) : (
          <PageButton label={t("intro.signIn")} onPress={onSignIn} />
        )
      }
    />
  )
}

/**
 * The linked report is drawn with the app's one report row, so it reads exactly as it will in Your reports;
 * the row opens the report, which leaves Your reports as the one action.
 */
function ClaimedReport({ report }: { report: ReportDTO }) {
  const { t } = useT("web-claims")
  const router = useRouter()
  const title = report.title?.trim() || t(reportKindLabelKey(report.category, report.type))

  return (
    <PageState
      title={t("linked.title")}
      body={t("linked.body")}
      actions={<PageButton label={t("linked.yourReports")} variant="secondary" onPress={() => router.push("/reports")} />}
    >
      {/* A one-column grid track: the row's one-line title must truncate at the page edge, not size the box. */}
      <div className="mt-6 grid grid-cols-1">
        <ReportRowView
          id={report.id}
          category={report.category}
          status={report.status}
          title={title}
          lat={report.lat}
          lng={report.lng}
          thumbUrl={reportThumbUrl(report)}
          subtitle={report.addr?.trim() || null}
          card
          onPress={() => router.push(`/pin/${report.id}`)}
        />
      </div>
    </PageState>
  )
}

function ClaimingState() {
  const { t } = useT("web-claims")
  return <PageState title={t("intro.title")} body={t("linking")} live />
}

/**
 * A spent, wrong or already-linked code cannot succeed on a retry, so those offer Your reports instead:
 * a code this account already used put the report there.
 */
function ErrorState({
  title,
  message,
  onRetry,
  onYourReports,
}: {
  title?: string
  message: string
  onRetry: () => void
  onYourReports?: () => void
}) {
  const { t } = useT("web-claims")
  return (
    <PageState
      title={title ?? t("error.title")}
      body={message}
      actions={
        onYourReports ? (
          <PageButton label={t("linked.yourReports")} variant="secondary" onPress={onYourReports} />
        ) : (
          <PageButton label={t("error.retry")} variant="secondary" onPress={onRetry} />
        )
      }
    />
  )
}

interface ClaimError {
  message: string
  final: boolean
}

const FINAL_CLAIM_ERRORS: ReadonlySet<string> = new Set([ErrorCode.NOT_FOUND, ErrorCode.VALIDATION, ErrorCode.CONFLICT])

/** Maps server error codes, never raw server message text, to localized copy. */
function claimError(err: unknown, t: (key: string) => string): ClaimError {
  return {
    message: errorMessage(
      err,
      {
        NOT_FOUND: t("error.code.notFound"),
        VALIDATION: t("error.code.validation"),
        CONFLICT: t("error.code.conflict"),
        UNAUTHORIZED: t("error.code.unauthorized"),
      },
      { fallback: t("error.code.fallback") },
    ),
    final: FINAL_CLAIM_ERRORS.has(toAppError(err).code),
  }
}
