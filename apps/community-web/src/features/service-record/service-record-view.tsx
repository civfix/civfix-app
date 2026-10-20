"use client"

import * as React from "react"
import { BadgeCheck, Copy, ShieldX } from "lucide-react"
import {
  ErrorCode,
  formatCertificateCode,
  normalizeCertificateCode,
  type VerifyCertificateResponse,
  toAppError,
} from "@civfix/contract"
import { formatCertificateHours, formatCount } from "@civfix/ui/helpers"
import { safeDateFormat } from "@civfix/contract/datetime"
import { EMPTY_VALUE, useT } from "@civfix/ui/i18n"


import { DetailShell } from "@/components/detail-shell"
import { PageButton } from "@/components/standalone/page-button"
import { PageState } from "@/components/standalone/page-state"
import { api } from "@/lib/api"
import { replaceUrlInPlace } from "@/lib/replace-url"
import {
  SERVICE_RECORD_SEGMENT,
  serviceRecordCodeFromPath,
  serviceRecordPath,
} from "@/features/service-record/service-record-code"

const COPIED_FLASH_MS = 2000

// The printed "CFX-XXXX-XXXX-XXXX" form is 18 characters, so this leaves one to spare; normalization
// strips the separators anyway.
const CODE_INPUT_MAX_LENGTH = 19

/**
 * The public certificate verification page, for a registrar or court clerk holding a printed transcript
 * with no civfix account. It is plain DOM rather than a @civfix/ui body because react-native-web bodies
 * print badly (absolutely positioned flex scaffolding, no page breaks), and printing is a first-class use
 * here. The response is deliberately thin: everything shown is already printed on the document.
 */

/** `record` covers both verdicts; `status` distinguishes them. */
type Phase =
  | { readonly kind: "idle" }
  | { readonly kind: "checking" }
  | { readonly kind: "record"; readonly record: VerifyCertificateResponse }
  | { readonly kind: "error"; readonly reason: "notFound" | "badCode" | "network" }

export function ServiceRecordView() {
  const { i18n } = useT("web-service-record")
  const locale = i18n.language

  const [phase, setPhase] = React.useState<Phase>({ kind: "idle" })
  const [input, setInput] = React.useState("")

  // Only the latest request may write state, so a fast second submit is never overwritten by the first
  // response landing late.
  const requestSeq = React.useRef(0)
  // StrictMode double-invokes effects; a ref survives that, so the mount seed runs once.
  const seeded = React.useRef(false)

  const verify = React.useCallback(async (code: string) => {
    const seq = ++requestSeq.current
    setPhase({ kind: "checking" })
    try {
      const record = await api.verifyServiceHoursCertificate({ code })
      if (requestSeq.current !== seq) return
      setPhase({ kind: "record", record })
    } catch (err) {
      if (requestSeq.current !== seq) return
      // NOT_FOUND (no such code) and VALIDATION (the server rejected the shape) are the two verdicts a
      // verifier can act on; everything else - offline, 5xx, rate limit - is "we could not reach civfix".
      const { code: errorCode } = toAppError(err)
      setPhase({
        kind: "error",
        reason:
          errorCode === ErrorCode.NOT_FOUND
            ? "notFound"
            : errorCode === ErrorCode.VALIDATION
              ? "badCode"
              : "network",
      })
    }
  }, [])

  React.useEffect(() => {
    if (seeded.current) return
    seeded.current = true
    const source = serviceRecordCodeFromPath(
      typeof window === "undefined" ? null : window.location.pathname,
    )
    if (source.kind === "code") {
      setInput(formatCertificateCode(source.code))
      void verify(source.code)
    } else if (source.kind === "invalid") {
      setInput(source.raw)
      setPhase({ kind: "error", reason: "badCode" })
    }
  }, [verify])

  const onSubmit = React.useCallback(
    () => {
      // The same normalization as the URL path, so a typed code behaves exactly like one from a link.
      const code = normalizeCertificateCode(input)
      if (code === null) {
        requestSeq.current += 1 // abandon anything in flight so it cannot overwrite this verdict
        setPhase({ kind: "error", reason: "badCode" })
        return
      }
      // Replace, not push, so Back leaves the page rather than walking back through typed codes.
      if (typeof window !== "undefined") {
        replaceUrlInPlace(serviceRecordPath(code))
      }
      void verify(code)
    },
    [input, verify],
  )

  const reset = React.useCallback(() => {
    requestSeq.current += 1
    setInput("")
    setPhase({ kind: "idle" })
    if (typeof window !== "undefined") {
      replaceUrlInPlace(`/${SERVICE_RECORD_SEGMENT}/`)
    }
  }, [])

  const onInput = React.useCallback((next: string) => {
    setInput(next)
    setPhase((current) => (current.kind === "error" ? { kind: "idle" } : current))
  }, [])

  return (
    <div className="sr-page">
      <DetailShell>
        {phase.kind === "record" ? (
          <RecordVerdict record={phase.record} locale={locale} onReset={reset} />
        ) : (
          <CodeForm
            value={input}
            onChange={onInput}
            onSubmit={onSubmit}
            checking={phase.kind === "checking"}
            error={phase.kind === "error" ? phase.reason : null}
          />
        )}
      </DetailShell>
    </div>
  )
}

const ERROR_KEY = { notFound: "not_found", badCode: "bad_code", network: "error" } as const

/**
 * A failed check keeps the form and the typed code, with the reason under the field: "check it for typos"
 * is only useful while the code is still there to correct.
 */
function CodeForm({
  value,
  onChange,
  onSubmit,
  checking,
  error,
}: {
  value: string
  onChange: (next: string) => void
  onSubmit: () => void
  checking: boolean
  error: "notFound" | "badCode" | "network" | null
}) {
  const { t } = useT("web-service-record")
  const inputId = React.useId()
  const errorId = React.useId()

  return (
    <PageState title={t("title")} body={t("subtitle")}>
      <form
        className="mt-6 flex max-w-sm flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (!checking) onSubmit()
        }}
      >
        <label className="text-footnote font-semibold text-text" htmlFor={inputId}>
          {t("enter_code")}
        </label>
        <input
          id={inputId}
          className={`h-12 w-full rounded-md border bg-surface px-4 font-mono text-headline text-text placeholder:text-text-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            error ? "border-danger" : "border-outline"
          }`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t("code_placeholder")}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={CODE_INPUT_MAX_LENGTH}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        {error ? (
          <p id={errorId} role="alert" className="text-footnote text-danger">
            {t(ERROR_KEY[error])}
          </p>
        ) : null}
        <PageButton
          label={checking ? t("checking") : t("verify")}
          disabled={checking || value.trim().length === 0}
          onPress={onSubmit}
        />
      </form>
      <Disclaimer />
    </PageState>
  )
}

/**
 * Both verdicts carry the disclaimer, because both confirm only the existence and totals of a record,
 * never its individual activities.
 */
function RecordVerdict({
  record,
  locale,
  onReset,
}: {
  record: VerifyCertificateResponse
  locale: string
  onReset: () => void
}) {
  const { t } = useT("web-service-record")
  const revoked = record.status === "revoked"
  const holder = record.holderName?.trim() || (record.holderHandle ? `@${record.holderHandle}` : null)
  const VerdictGlyph = revoked ? ShieldX : BadgeCheck

  return (
    <section aria-live="polite">
      <h1 className="flex items-center gap-2 text-title1 font-bold text-text">
        <VerdictGlyph className={`h-7 w-7 shrink-0 ${revoked ? "text-danger" : "text-success"}`} aria-hidden="true" />
        {revoked ? t("revoked_title") : t("valid_title")}
      </h1>
      {revoked ? (
        <p className="mt-2 max-w-prose text-body text-text-2">
          {t("revoked_body", { date: formatDate(record.revokedAt, locale) })}
        </p>
      ) : holder !== null ? (
        <p className="mt-2 max-w-prose text-body text-text-2">{t("valid_subtitle", { name: holder })}</p>
      ) : null}
      {revoked ? null : <p className="sr-only">{t("valid_a11y")}</p>}

      {/* The withdrawal sits on the code line in words, so a black-and-white printout still says it. */}
      <p className="sr-code mt-4 flex flex-wrap items-baseline gap-x-3 font-mono text-title3 font-semibold text-text">
        {formatCertificateCode(record.code)}
        {revoked ? (
          <span className="font-sans text-headline text-danger">
            {t("withdrawn_on", { date: formatDate(record.revokedAt, locale) })}
          </span>
        ) : null}
      </p>

      {revoked ? <h2 className="mt-6 text-footnote font-semibold text-text-2">{t("issued_heading")}</h2> : null}
      <dl className={`sr-facts border-t border-separator ${revoked ? "mt-2" : "mt-6"}`}>
        <Field muted={revoked} label={t("issued")} value={formatDate(record.issuedAt, locale)} />
        <Field muted={revoked} label={t("hours")} value={formatCertificateHours(record.totalHours, locale)} />
        <Field muted={revoked} label={t("activities")} value={formatCount(record.entryCount, locale)} />
        {record.periodStart && record.periodEnd && (
          <Field
            muted={revoked}
            label={t("period")}
            value={t("period_value", {
              start: formatDate(record.periodStart, locale),
              end: formatDate(record.periodEnd, locale),
            })}
          />
        )}
        {record.jurisdictionNames && record.jurisdictionNames.length > 0 && (
          <Field muted={revoked} label={t("communities")} value={record.jurisdictionNames.join(", ")} />
        )}
        {record.documentSha256 && <Fingerprint sha256={record.documentSha256} />}
      </dl>

      <Disclaimer />

      <div className="sr-no-print mt-6 flex flex-wrap items-center gap-3">
        <PageButton label={t("print")} variant="secondary" onPress={() => window.print()} />
        <PageButton label={t("try_again")} variant="tertiary" onPress={onReset} />
      </div>
    </section>
  )
}

function Field({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-separator py-3">
      <dt className="text-footnote text-text-2">{label}</dt>
      <dd className={`text-right text-body tabular-nums ${muted ? "text-text-2" : "text-text"}`}>{value}</dd>
    </div>
  )
}

/**
 * Copy is best-effort: the Clipboard API is unavailable on insecure origins and in some embedded
 * browsers, and the value stays selectable either way.
 */
function Fingerprint({ sha256 }: { sha256: string }) {
  const { t } = useT("web-service-record")
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_FLASH_MS)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = React.useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return
    navigator.clipboard.writeText(sha256).then(
      () => setCopied(true),
      () => {
        // Permission denied / insecure origin: the value is still on screen and selectable.
      },
    )
  }, [sha256])

  return (
    <div className="border-b border-separator py-3">
      <dt className="text-footnote text-text-2">{t("fingerprint")}</dt>
      <dd className="mt-1 flex items-start gap-2">
        <code className="min-w-0 flex-1 break-all font-mono text-footnote text-text">{sha256}</code>
        <button
          type="button"
          onClick={copy}
          aria-label={t("fingerprint_copy_a11y")}
          className="sr-no-print inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-text-2 transition-colors duration-d2 ease-out hover:bg-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
        </button>
        {/* Outside the button: its accessible name is fixed by aria-label, so text inside it is never
            announced. The region stays mounted so screen readers pick up the change. */}
        <span role="status" className="sr-no-print shrink-0 py-3 text-footnote font-semibold text-text-2">
          {copied ? t("copied") : ""}
        </span>
      </dd>
    </div>
  )
}

/** Rendered in every state, including the empty form, so a verifier never sees it only after a match. */
function Disclaimer() {
  const { t } = useT("web-service-record")
  return <p className="sr-disclaimer mt-6 max-w-prose text-footnote text-text-2">{t("disclaimer")}</p>
}

const ISSUED_DATE_OPTIONS: Intl.DateTimeFormatOptions = { dateStyle: "medium" }

/** An absent or unparseable timestamp renders as a placeholder, never "Invalid Date". */
function formatDate(iso: string | null | undefined, locale: string): string {
  return safeDateFormat(iso, locale, ISSUED_DATE_OPTIONS) || EMPTY_VALUE
}
