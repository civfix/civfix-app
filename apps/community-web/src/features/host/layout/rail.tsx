"use client"

import { ArrowLeft } from "lucide-react"
import { useT } from "@civfix/ui/i18n"

import { Wordmark } from "@/components/brand"
import { cn } from "@/lib/utils"

import { ConsoleLink } from "./console-link"
import type { ConsoleNavItem } from "./nav-items"

export interface ConsoleRailProps {
  items: readonly ConsoleNavItem[]
  activeId: string | null
  compact: boolean
  back?: { label: string; href: string }
}

const ITEM_CLASS =
  "flex min-h-11 items-center gap-token-3 rounded-sm text-body font-semibold transition-colors duration-d1 focus-visible:outline-none focus-visible:shadow-console-ring"

/**
 * The console's side rail: the civfix wordmark first (the way back to the app, as on every page outside
 * the shell), then the way up to your events when inside one, then the sections. The selected section is
 * full ink on the fill, the rest secondary ink, as in the app's tab bar.
 */
export function ConsoleRail({ items, activeId, compact, back }: ConsoleRailProps) {
  const { t } = useT("host-common")
  return (
    <nav
      aria-label={t("shell.sections")}
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col gap-token-1 overflow-y-auto border-r border-console-line bg-console-surface px-token-2 py-token-4 md:flex",
        compact ? "w-[64px] items-center" : "w-[232px]",
      )}
    >
      {/* Leaving the console for the app is a full page load, not a transition inside the console's router. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/"
        aria-label={t("shell.home")}
        className={cn(
          "mb-token-3 flex min-h-11 items-center rounded-sm focus-visible:outline-none focus-visible:shadow-console-ring",
          compact ? "justify-center" : "px-token-3",
        )}
      >
        <Wordmark size={compact ? 18 : 24} />
      </a>
      {back ? (
        <ConsoleLink
          href={back.href}
          title={compact ? back.label : undefined}
          className={cn(
            ITEM_CLASS,
            "mb-token-2 text-console-ink-2 hover:bg-console-surface-alt/60 hover:text-console-ink",
            compact ? "w-11 justify-center px-0" : "px-token-3",
          )}
        >
          <ArrowLeft aria-hidden className="h-[18px] w-[18px] shrink-0" />
          {compact ? <span className="sr-only">{back.label}</span> : <span className="min-w-0 flex-1 truncate">{back.label}</span>}
        </ConsoleLink>
      ) : null}
      {items.map((item) => {
        const Icon = item.icon
        const active = item.id === activeId
        return (
          <ConsoleLink
            key={item.id}
            href={item.href}
            aria-current={active ? "page" : undefined}
            title={compact ? item.label : undefined}
            className={cn(
              ITEM_CLASS,
              compact ? "w-11 justify-center px-0" : "px-token-3",
              active
                ? "bg-console-surface-alt text-console-ink"
                : "text-console-ink-2 hover:bg-console-surface-alt/60 hover:text-console-ink",
            )}
          >
            <Icon aria-hidden className="h-[18px] w-[18px] shrink-0" />
            {compact ? (
              <span className="sr-only">{item.label}</span>
            ) : (
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
            )}
          </ConsoleLink>
        )
      })}
    </nav>
  )
}
