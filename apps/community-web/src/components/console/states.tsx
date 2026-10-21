"use client"

import { Lock, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useT } from "@civfix/ui/i18n"

import { cn } from "@/lib/utils"

import { ConsoleButton } from "./button"

export type SkeletonShape = "text" | "row" | "card" | "kpi" | "chart"

const SKELETON_SHAPES: Record<SkeletonShape, string> = {
  text: "h-4 w-full rounded-xs",
  row: "h-11 w-full rounded-sm",
  card: "h-24 w-full rounded-md",
  kpi: "h-20 w-full rounded-md",
  chart: "h-48 w-full rounded-md",
}

export function Skeleton({
  shape = "text",
  className,
}: {
  shape?: SkeletonShape
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "block animate-pulse bg-console-surface-alt",
        SKELETON_SHAPES[shape],
        className,
      )}
    />
  )
}

export function LoadingState({
  shape = "row",
  count = 5,
  className,
}: {
  shape?: SkeletonShape
  count?: number
  className?: string
}) {
  const { t } = useT("host-common")
  return (
    <div role="status" className={cn("flex flex-col gap-token-2", className)}>
      <span className="sr-only">{t("state.loading")}</span>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} shape={shape} />
      ))}
    </div>
  )
}

/**
 * The app's in-surface state, drawn for the console: a title that says what is empty or failed, one line of
 * why, at most one action. No icon bubble, tint or dashed panel, so a console state reads like the same
 * state in the app.
 */
function StateHeading({ title, body }: { title: string; body?: string }) {
  return (
    <>
      <p className="text-title3 font-semibold text-console-ink">{title}</p>
      {body ? <p className="max-w-sm text-footnote text-console-ink-2">{body}</p> : null}
    </>
  )
}

export type EmptyTone = "neutral" | "sun" | "moss" | "bloom" | "sky" | "lilac"

export interface EmptyStateProps {
  /** Kept for callers; states draw no glyph (the app's state anatomy). */
  icon?: LucideIcon
  title?: string
  body?: string
  /** Kept for callers; states carry no tint. */
  tone?: EmptyTone
  variant?: "none" | "filtered"
  cta?: { label: string; onPress: () => void }
  onClearFilters?: () => void
  className?: string
}

export function EmptyState({
  title,
  body,
  variant = "none",
  cta,
  onClearFilters,
  className,
}: EmptyStateProps) {
  const { t } = useT("host-common")
  const resolvedTitle =
    title ?? (variant === "filtered" ? t("state.empty_filtered_title") : t("state.empty_title"))
  const resolvedBody =
    body ?? (variant === "filtered" ? t("state.empty_filtered_body") : undefined)
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-token-2 px-token-6 py-token-8 text-center",
        className,
      )}
    >
      <StateHeading title={resolvedTitle} body={resolvedBody} />
      {variant === "filtered" || cta ? (
        <div className="mt-token-1 flex items-center gap-token-2">
          {variant === "filtered" && onClearFilters ? (
            <ConsoleButton variant="outline" size="sm" onClick={onClearFilters}>
              {t("action.clear_filters")}
            </ConsoleButton>
          ) : null}
          {cta ? (
            <ConsoleButton variant="outline" size="sm" onClick={cta.onPress}>
              {cta.label}
            </ConsoleButton>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function ErrorRegion({
  title,
  body,
  onRetry,
  className,
}: {
  title?: string
  body?: string
  onRetry?: () => void
  className?: string
}) {
  const { t } = useT("host-common")
  return (
    <div
      role="alert"
      className={cn("flex items-center gap-token-3 py-token-3", className)}
    >
      <div className="min-w-0 flex-1">
        <p className="text-headline font-semibold text-console-ink">{title ?? t("state.error_title")}</p>
        <p className="text-footnote text-console-ink-2">{body ?? t("state.error_body")}</p>
      </div>
      {onRetry ? (
        <ConsoleButton variant="outline" size="sm" onClick={onRetry} className="shrink-0">
          {t("action.retry")}
        </ConsoleButton>
      ) : null}
    </div>
  )
}

interface ExitStateProps {
  title?: string
  body?: string
  exitLabel?: string
  onExit?: () => void
  className?: string
}

function ExitState({
  icon: Glyph,
  title,
  body,
  exitLabel,
  onExit,
  className,
}: {
  icon?: LucideIcon
  title: string
  body: string
  exitLabel?: string
  onExit?: () => void
  className?: string
}) {
  const { t } = useT("host-common")
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-token-2 px-token-6 py-token-10 text-center",
        className,
      )}
    >
      {Glyph ? <Glyph aria-hidden className="mb-token-1 h-8 w-8 text-console-ink-3" /> : null}
      <StateHeading title={title} body={body} />
      {onExit ? (
        <ConsoleButton variant="outline" size="sm" onClick={onExit} className="mt-token-2">
          {exitLabel ?? t("action.back_to_events")}
        </ConsoleButton>
      ) : null}
    </div>
  )
}

export function NoAccessState({ title, body, ...rest }: ExitStateProps) {
  const { t } = useT("host-common")
  return (
    // The app's denied state (HostBodyState) carries the lock; the console's twin says it the same way.
    <ExitState
      icon={Lock}
      title={title ?? t("state.no_access_title")}
      body={body ?? t("state.no_access_body")}
      {...rest}
    />
  )
}

export function NotFoundState({ title, body, ...rest }: ExitStateProps) {
  const { t } = useT("host-common")
  return (
    <ExitState
      title={title ?? t("state.not_found_title")}
      body={body ?? t("state.not_found_body")}
      {...rest}
    />
  )
}

function OfflineState({
  title,
  body,
  onRetry,
  retryLabel,
  className,
}: {
  title?: string
  body?: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
}) {
  const { t } = useT("host-common")
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-token-2 px-token-6 py-token-8 text-center",
        className,
      )}
    >
      <StateHeading title={title ?? t("state.offline_title")} body={body ?? t("state.offline_body")} />
      {onRetry ? (
        <ConsoleButton variant="outline" size="sm" onClick={onRetry} className="mt-token-1">
          {retryLabel ?? t("action.retry")}
        </ConsoleButton>
      ) : null}
    </div>
  )
}

export interface StateGateProps {
  loading?: boolean
  error?: boolean
  offline?: boolean
  forbidden?: boolean
  notFound?: boolean
  empty?: boolean
  onRetry?: () => void
  skeleton?: ReactNode
  errorState?: ReactNode
  offlineState?: ReactNode
  forbiddenState?: ReactNode
  notFoundState?: ReactNode
  emptyState?: ReactNode
  children: ReactNode
}

export function StateGate({
  loading,
  error,
  offline,
  forbidden,
  notFound,
  empty,
  onRetry,
  skeleton,
  errorState,
  offlineState,
  forbiddenState,
  notFoundState,
  emptyState,
  children,
}: StateGateProps) {
  if (loading) return <>{skeleton ?? <LoadingState />}</>
  if (offline) return <>{offlineState ?? <OfflineState onRetry={onRetry} />}</>
  if (forbidden) return <>{forbiddenState ?? <NoAccessState />}</>
  if (notFound) return <>{notFoundState ?? <NotFoundState />}</>
  if (error) return <>{errorState ?? <ErrorRegion onRetry={onRetry} />}</>
  if (empty) return <>{emptyState ?? <EmptyState />}</>
  return <>{children}</>
}
