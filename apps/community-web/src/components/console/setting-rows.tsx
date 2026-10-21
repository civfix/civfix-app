"use client"

import type { ReactNode } from "react"
import { ArrowUpRight, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

import { ConsoleLink } from "@/features/host/layout/console-link"

export interface SettingRowItem {
  key: string
  label: string
  value?: ReactNode
  /** An in-console destination (chevron) or a page outside it (outward arrow). */
  href?: string
  external?: boolean
  /**
   * A page of the civfix app outside the console's router: a full page load, but a chevron, because in the app
   * it is a pushed page and not a place that leaves civfix.
   */
  inApp?: boolean
}

/**
 * The app's settings list (`SettingsSection` + `ListRow variant="setting"`) drawn for the console: one card
 * on the grouped ground, label in body, value in secondary ink at the trailing edge, a chevron where the row
 * opens a section and an outward arrow where it leaves the console. `flush` is `ListRow inset="none"`: the
 * rows on the ground itself, aligned with the list above them, with no card.
 */
export function SettingRows({
  items,
  label,
  flush = false,
}: {
  items: readonly SettingRowItem[]
  label?: string
  flush?: boolean
}) {
  return (
    <section className="flex flex-col gap-token-2">
      {label ? <h2 className="text-footnote font-semibold text-console-ink">{label}</h2> : null}
      <div className={flush ? undefined : "overflow-hidden rounded-md bg-console-surface"}>
        {items.map((item, index) => {
          const body = (
            <>
              <span className="shrink-0 text-body text-console-ink">{item.label}</span>
              {/* A long value (an address, a URL) gives way to the label and truncates. */}
              <span className="min-w-0 flex-1 truncate text-right text-body text-console-ink-2">
                {item.value ?? null}
              </span>
              {item.href ? (
                item.external ? (
                  <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0 text-console-ink-3" />
                ) : (
                  <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-console-ink-3" />
                )
              ) : null}
            </>
          )
          const rowClass = cn(
            "flex min-h-[52px] items-center gap-token-3 py-token-3",
            !flush && "px-token-4",
            index > 0 && "border-t border-console-line",
            item.href && "transition-colors duration-d1 hover:bg-console-surface-alt/60 focus-visible:outline-none focus-visible:shadow-console-ring",
          )
          if (!item.href) {
            return (
              <div key={item.key} className={rowClass}>
                {body}
              </div>
            )
          }
          return item.external || item.inApp ? (
            <a key={item.key} href={item.href} className={rowClass}>
              {body}
            </a>
          ) : (
            <ConsoleLink key={item.key} href={item.href} className={rowClass}>
              {body}
            </ConsoleLink>
          )
        })}
      </div>
    </section>
  )
}
