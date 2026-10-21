"use client"

import type { ReactNode } from "react"
import { ArrowLeft, ChevronLeft } from "lucide-react"

import { ConsoleLink } from "./console-link"

export interface ConsoleTopbarProps {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  /** On a phone, where there is no rail, the way up sits before the title. */
  back?: { label: string; href: string }
  extra?: ReactNode
  /** A phone: the app's detail toolbar (chevron and the page's name on one line), the context under it. */
  compact?: boolean
}

/**
 * The page header: the title (it wraps; an event's name is never cut), one line of facts under it, and
 * the actions at the trailing edge. Solid ground, no blur.
 */
export function ConsoleTopbar({ title, subtitle, actions, back, extra, compact = false }: ConsoleTopbarProps) {
  if (compact && back) {
    return (
      <header className="sticky top-0 z-console-topbar flex flex-col border-b border-console-line bg-console-surface px-token-2 pb-token-2">
        <div className="flex min-h-11 items-center gap-token-1">
          <ConsoleLink
            href={back.href}
            aria-label={back.label}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-console-ink focus-visible:outline-none focus-visible:shadow-console-ring"
          >
            <ChevronLeft aria-hidden className="h-5 w-5" />
          </ConsoleLink>
          <h1 className="min-w-0 flex-1 truncate text-headline font-semibold text-console-ink">{title}</h1>
          {actions ? <div className="flex shrink-0 items-center gap-token-2 pr-token-2">{actions}</div> : null}
        </div>
        {subtitle ? <div className="px-token-3 text-footnote text-console-ink-2">{subtitle}</div> : null}
        {extra}
      </header>
    )
  }
  return (
    <header className="sticky top-0 z-console-topbar flex flex-col gap-token-2 border-b border-console-line bg-console-surface px-token-4 py-token-3 md:px-token-6">
      {back ? (
        <ConsoleLink
          href={back.href}
          className="-ml-token-1 inline-flex min-h-11 items-center gap-token-1 self-start rounded-sm px-token-1 text-footnote font-semibold text-console-ink-2 hover:text-console-ink focus-visible:outline-none focus-visible:shadow-console-ring"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          {back.label}
        </ConsoleLink>
      ) : null}
      <div className="flex flex-wrap items-start gap-token-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-title2 font-bold text-console-ink">{title}</h1>
          {subtitle ? <div className="mt-token-1 text-footnote text-console-ink-2">{subtitle}</div> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-token-2">{actions}</div> : null}
      </div>
      {extra}
    </header>
  )
}
