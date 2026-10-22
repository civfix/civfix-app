"use client"

import { Fragment, useId } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export interface SegmentedOption<V extends string> {
  value: V
  label: string
  icon?: LucideIcon
  disabled?: boolean
  disabledReason?: string
}

export interface SegmentedControlProps<V extends string> {
  options: readonly SegmentedOption<V>[]
  value: V
  onChange: (value: V) => void
  size?: "sm" | "md"
  label?: string
  className?: string
}

const SEGMENT_SIZE = {
  sm: "h-7 px-token-2 text-caption",
  md: "h-9 px-token-3 text-footnote",
} as const

export function SegmentedControl<V extends string>({
  options,
  value,
  onChange,
  size = "md",
  label,
  className,
}: SegmentedControlProps<V>) {
  const reasonIdBase = useId()
  return (
    // The track is `console-quiet`, not a plain fill: fill is the grouped canvas's own grey, so on the canvas the
    // track would vanish and the chosen segment would float alone.
    <div
      role="group"
      aria-label={label}
      className={cn(
        "no-scrollbar inline-flex max-w-full items-center gap-token-1 overflow-x-auto rounded-md bg-console-quiet p-token-1",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        const Icon = option.icon
        const reasonId =
          option.disabled && option.disabledReason ? `${reasonIdBase}-${option.value}` : undefined
        return (
          <Fragment key={option.value}>
            <button
              type="button"
              aria-pressed={active}
              // aria-disabled keeps the option focusable so its disabled reason can be heard.
              aria-disabled={option.disabled || undefined}
              aria-describedby={reasonId}
              title={option.disabled ? option.disabledReason : undefined}
              onClick={() => {
                if (!option.disabled) onChange(option.value)
              }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm font-semibold transition-colors duration-d1 ease-out focus-visible:outline-none focus-visible:shadow-console-ring",
                SEGMENT_SIZE[size],
                // The app's segmented control: the chosen segment raised as a surface, the rest quiet on the fill.
                active
                  ? "bg-console-surface text-console-ink"
                  : "text-console-ink-3 hover:text-console-ink-2",
                option.disabled && "cursor-not-allowed opacity-50",
              )}
            >
              {Icon ? <Icon aria-hidden className="h-3.5 w-3.5" /> : null}
              {option.label}
            </button>
            {reasonId ? (
              <span id={reasonId} className="sr-only">
                {option.disabledReason}
              </span>
            ) : null}
          </Fragment>
        )
      })}
    </div>
  )
}
