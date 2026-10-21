"use client"

import { Calendar } from "lucide-react"
import * as React from "react"
import { isoFromDatetimeLocal } from "@civfix/contract/datetime"
import { useT } from "@civfix/ui/i18n"

import { useConsoleFormat } from "@/features/host/format"
import { cn } from "@/lib/utils"

import { CONSOLE_INPUT_CLASSES } from "./inputs"

const FOCUSED_CLASSES = "peer-focus:border-action peer-focus:shadow-[inset_0_0_0_1px_var(--action)]"
const INVALID_CLASSES =
  "border-danger peer-focus:border-danger peer-focus:shadow-[inset_0_0_0_1px_var(--danger)]"
const DISABLED_CLASSES =
  "peer-disabled:cursor-not-allowed peer-disabled:bg-console-surface-alt peer-disabled:text-console-ink-3"

// A datetime-local value is a wall clock with no zone. Read as UTC it is one exact instant on that clock
// (UTC has no DST gaps), so the console's stamp formats it in UTC without moving the day or the hour.
const WALL_CLOCK_ZONE = "UTC"

export interface DateTimeFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "placeholder"> {
  /** A `datetime-local` value ("2026-10-25T20:33") or "" for none; stored and submitted as is. */
  value: string
  onChange: (value: string) => void
  invalid?: boolean
}

/**
 * The console's date-and-time field: it shows the value the way the app does ("Sun, Oct 25, 8:33 PM") over
 * the browser's own `datetime-local` input, kept invisible because it renders "mm/dd/yyyy, --:-- --".
 * The input still takes every click, the keyboard and the label, and opens its picker.
 */
export const DateTimeField = React.forwardRef<HTMLInputElement, DateTimeFieldProps>(
  ({ value, onChange, invalid, className, onClick, onKeyDown, ...props }, ref) => {
    const { t } = useT("common-datetime")
    const { stamp } = useConsoleFormat()
    const wallClock = isoFromDatetimeLocal(value, WALL_CLOCK_ZONE)
    const shown =
      wallClock.kind === "empty"
        ? null
        : wallClock.kind === "instant"
          ? stamp(wallClock.iso, WALL_CLOCK_ZONE)
          : value

    const showPicker = (input: HTMLInputElement) => {
      try {
        input.showPicker?.()
      } catch {
        // showPicker throws without user activation, in a cross-origin frame or once already open; the
        // focused input still opens from its own click or keyboard handling.
      }
    }

    return (
      <span className={cn("relative block w-full", className)}>
        <input
          ref={ref}
          type="datetime-local"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onClick={(event) => {
            onClick?.(event)
            showPicker(event.currentTarget)
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event)
            // The segments are invisible, so Enter and Space open the picker instead of editing by sight.
            if (event.defaultPrevented || (event.key !== "Enter" && event.key !== " ")) return
            event.preventDefault()
            showPicker(event.currentTarget)
          }}
          aria-invalid={invalid || undefined}
          className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          {...props}
        />
        <span
          aria-hidden
          className={cn(
            CONSOLE_INPUT_CLASSES,
            "flex items-center gap-token-2",
            FOCUSED_CLASSES,
            invalid && INVALID_CLASSES,
            DISABLED_CLASSES,
          )}
        >
          <Calendar className="h-4 w-4 shrink-0 text-console-ink-3" />
          <span className={cn("min-w-0 truncate", shown === null && "text-console-ink-3")}>
            {shown ?? t("placeholder.pick_date_time")}
          </span>
        </span>
      </span>
    )
  },
)
DateTimeField.displayName = "DateTimeField"
