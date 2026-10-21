"use client"

import { cn } from "@/lib/utils"

export interface SectionTab<V extends string> {
  value: V
  label: string
}

/**
 * Content tabs for switching what a page shows (the app's profile tab bar): words on a rule, the current one
 * underlined in ink, scrolling sideways when they don't fit, so a phone never clips "Sign-up page". A segmented
 * control stays for filtering a list.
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
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("-mx-token-4 flex overflow-x-auto border-b border-console-line px-token-4 md:mx-0 md:px-0", className)}
    >
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "-mb-px shrink-0 whitespace-nowrap border-b-2 px-token-3 py-token-2 text-footnote font-semibold transition-colors duration-d1 first:pl-0 focus-visible:outline-none focus-visible:shadow-console-ring",
              active
                ? "border-console-ink text-console-ink"
                : "border-transparent text-console-ink-2 hover:text-console-ink",
            )}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
