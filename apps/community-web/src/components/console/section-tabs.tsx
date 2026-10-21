"use client"

import { useRef } from "react"
import type { KeyboardEvent } from "react"

import { cn } from "@/lib/utils"

export interface SectionTab<V extends string> {
  value: V
  label: string
}

/**
 * Content tabs for switching what a page shows, drawn like the app's profile tab bar (DECISIONS "Tabs inside a
 * screen"): the current tab in full ink on a lozenge, the rest secondary ink, no track and no rule. The row
 * scrolls sideways when a locale's labels outgrow a phone, so "Sign-up page" is never clipped. A segmented
 * control stays for filtering a list in place.
 *
 * The lozenge is `console-quiet` so it reads on either ground (surface on the grouped canvas, fill on a
 * surface); dark takes the next fill step, as the app's tab bar does, because surface on the near-black
 * canvas is too close to see.
 */
export function SectionTabs<V extends string>({
  tabs,
  value,
  onChange,
  label,
  className,
}: {
  tabs: readonly SectionTab<V>[]
  value: V
  onChange: (value: V) => void
  label: string
  className?: string
}) {
  const tabRefs = useRef(new Map<V, HTMLButtonElement>())

  // One tab stop for the whole row (the ARIA tabs pattern): arrows move between tabs and select as they go.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1
    const target =
      event.key === "ArrowRight"
        ? (index === last ? 0 : index + 1)
        : event.key === "ArrowLeft"
          ? (index === 0 ? last : index - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null
    if (target === null) return
    event.preventDefault()
    const next = tabs[target]
    if (!next) return
    tabRefs.current.get(next.value)?.focus()
    if (next.value !== value) onChange(next.value)
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      aria-orientation="horizontal"
      className={cn("no-scrollbar -mx-token-4 flex gap-token-1 overflow-x-auto px-token-1", className)}
    >
      {tabs.map((tab, index) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            ref={(node) => {
              if (node) tabRefs.current.set(tab.value, node)
              else tabRefs.current.delete(tab.value)
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-pill px-token-3 text-headline font-semibold transition-colors duration-d1 ease-out focus-visible:outline-none focus-visible:shadow-console-ring",
              active
                ? "bg-console-quiet text-console-ink dark:bg-[var(--fill-pressed)]"
                : "text-console-ink-2 hover:bg-console-quiet hover:text-console-ink",
            )}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
