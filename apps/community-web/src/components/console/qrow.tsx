"use client"

import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import { useT } from "@civfix/ui/i18n"

import { cn } from "@/lib/utils"

import { TIGHT_ROW_PAD_Y } from "./row-density"

export interface QRowProps {
  leading?: ReactNode
  title: ReactNode
  pressLabel?: string
  wrapTitle?: boolean
  clampTitle?: boolean
  ident?: string
  sub?: ReactNode
  chips?: ReactNode
  trailing?: ReactNode
  selected?: boolean
  current?: boolean
  selectable?: boolean
  selectLabel?: string
  onSelectChange?: (selected: boolean) => void
  onPress?: () => void
  density?: "tight" | "cozy"
  as?: "row" | "card"
  leadingAlign?: "center" | "start"
  disabled?: boolean
  className?: string
}

export function QRow({
  leading,
  title,
  pressLabel,
  wrapTitle,
  clampTitle,
  ident,
  sub,
  chips,
  trailing,
  selected,
  current,
  selectable,
  selectLabel,
  onSelectChange,
  onPress,
  density = "tight",
  as = "row",
  leadingAlign = "center",
  disabled,
  className,
}: QRowProps) {
  const { t } = useT("host-common")
  const interactive = Boolean(onPress) && !disabled

  // The app's row anatomy: the title, then ONE footnote line of facts in secondary ink (handle first, as a
  // person row reads, then the row's own facts, then its status words), never a mono ident or a chip row.
  const facts = [ident, sub, chips].filter((part) => part !== undefined && part !== null && part !== false)
  const titleBlock = (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span
        className={cn(
          "min-w-0 text-headline font-semibold text-console-ink",
          wrapTitle ? "break-words" : clampTitle ? "line-clamp-2 break-words" : "truncate",
        )}
      >
        {title}
      </span>
      {facts.length > 0 ? (
        <span className="flex min-w-0 flex-wrap items-center gap-x-1 text-footnote text-console-ink-2">
          {facts.map((part, index) => (
            <span key={index} className="flex min-w-0 items-center gap-x-1">
              {index > 0 ? <span aria-hidden>·</span> : null}
              <span className="min-w-0 truncate">{part}</span>
            </span>
          ))}
        </span>
      ) : null}
    </span>
  )

  return (
    <div
      className={cn(
        "group relative flex w-full min-w-0 items-center gap-token-3 text-left",
        density === "tight" ? `px-token-4 ${TIGHT_ROW_PAD_Y}` : "px-token-4 py-token-4",
        as === "card"
          ? "rounded-sm bg-console-surface"
          : "border-b border-console-line last:border-b-0",
        interactive && "transition-colors duration-d1 ease-out hover:bg-console-surface-alt/60",
        (current || selected) && "bg-console-surface-alt",
        disabled && "opacity-50",
        className,
      )}
    >
      {selectable ? (
        <input
          type="checkbox"
          aria-label={selectLabel ?? t("table.select_row")}
          checked={Boolean(selected)}
          disabled={disabled}
          onChange={(event) => onSelectChange?.(event.target.checked)}
          className="h-4 w-4 shrink-0 accent-console-accent"
        />
      ) : null}
      {leading ? (
        <span
          className={cn(
            "flex shrink-0 items-center",
            leadingAlign === "start" && "self-start pt-0.5",
          )}
        >
          {leading}
        </span>
      ) : null}
      {interactive ? (
        <button
          type="button"
          onClick={onPress}
          aria-label={pressLabel}
          aria-current={current ? "true" : undefined}
          className="flex min-w-0 flex-1 items-center gap-token-3 rounded-xs text-left focus-visible:outline-none focus-visible:shadow-console-ring"
        >
          {titleBlock}
          <ChevronRight
            aria-hidden
            className="h-4 w-4 shrink-0 text-console-ink-3"
          />
        </button>
      ) : (
        titleBlock
      )}
      {trailing ? (
        <span className="flex shrink-0 items-center gap-token-2 text-caption text-console-ink-3">
          {trailing}
        </span>
      ) : null}
    </div>
  )
}
