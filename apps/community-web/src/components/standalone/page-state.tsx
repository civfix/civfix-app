"use client"

import * as React from "react"

/**
 * One anatomy for every state of a standalone page (a link that worked, failed or needs a decision):
 * the heading says what happened, one paragraph says why or what next, then the actions. Left-aligned on
 * the same edge as the wordmark, with no panel, icon bubble or tint around it.
 */
export function PageState({
  title,
  body,
  actions,
  children,
  live = false,
}: {
  title: string
  body?: React.ReactNode
  actions?: React.ReactNode
  children?: React.ReactNode
  live?: boolean
}) {
  return (
    <section aria-live={live ? "polite" : undefined}>
      <h1 className="text-title1 font-bold text-text">{title}</h1>
      {body ? <p className="mt-2 max-w-prose text-body text-text-2">{body}</p> : null}
      {children}
      {actions ? <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div> : null}
    </section>
  )
}
