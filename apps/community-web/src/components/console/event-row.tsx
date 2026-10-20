"use client"

import { cn } from "@/lib/utils"

export interface ConsoleEventRowProps {
  title: string
  day: string
  month: string
  lead?: string | null
  leadTone?: "default" | "danger"
  time: string
  fact?: string | null
  place?: string | null
  onPress: () => void
  accessibilityLabel: string
}

/** Sentence case: the month is a label, not a shout, whatever casing the formatter produced. */
function sentenceCase(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toLocaleUpperCase() + text.slice(1).toLocaleLowerCase()
}

/**
 * The app's event row (`EventRowFace` in @civfix/ui) for the console, which is plain DOM: the 40pt date
 * mark (month over day, hairline, no tint), the title on up to two lines, one info line that leads with the
 * event's state when it is not simply upcoming, then the place. Same metrics, same order, same words.
 */
export function ConsoleEventRow({
  title,
  day,
  month,
  lead,
  leadTone = "default",
  time,
  fact,
  place,
  onPress,
  accessibilityLabel,
}: ConsoleEventRowProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={accessibilityLabel}
      className="flex min-h-16 w-full items-center gap-token-3 border-b border-console-line py-token-3 text-left transition-colors duration-d1 last:border-b-0 hover:bg-console-surface-alt/60 focus-visible:outline-none focus-visible:shadow-console-ring"
    >
      <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-sm border border-console-line">
        <span className="text-caption font-semibold leading-none text-console-ink">{sentenceCase(month)}</span>
        <span className="text-headline font-semibold leading-tight tabular-nums text-console-ink">{day}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="line-clamp-2 text-headline font-semibold text-console-ink">{title}</span>
        <span className="truncate text-footnote tabular-nums text-console-ink-2">
          {lead ? (
            <span className={cn("font-semibold", leadTone === "danger" ? "text-console-bloom-strong" : "text-console-ink")}>
              {lead}
            </span>
          ) : null}
          {lead && time ? " · " : null}
          {time}
          {fact ? ` · ${fact}` : null}
        </span>
        {place ? <span className="truncate text-footnote text-console-ink-2">{place}</span> : null}
      </span>
    </button>
  )
}
