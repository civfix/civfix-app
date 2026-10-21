"use client"

import { useT } from "@civfix/ui/i18n"

import { cn } from "@/lib/utils"

import type { ChipKind, ChipValue } from "./chip-kinds"
import { chipEntry } from "./chip-kinds"

export type ChipSize = "sm" | "md" | "dot"

export interface ChipProps<K extends ChipKind> {
  kind: K
  value: ChipValue<K>
  size?: ChipSize
  reason?: string
  className?: string
}

/**
 * Kinds whose value is a status a host acts on; only these keep a colour, and only in the word itself.
 * Roles, channels and visibility are facts, so they read as plain words (a role is a word, never a chip).
 */
const STATUS_KINDS = new Set<ChipKind>([
  "event-status",
  "registration-state",
  "registration-status",
  "attendance",
  "broadcast-status",
  "delivery-status",
  "org-verification",
  "seat-status",
  "waitlist-status",
  "page-state",
  "export-status",
] as ChipKind[])

const STATUS_TONE: Partial<Record<string, string>> = {
  moss: "text-console-moss-strong",
  sun: "text-console-sun-strong",
  bloom: "text-console-bloom-strong",
}

/**
 * An enum value written as a word: no pill, no glyph, no tint. A status keeps its tone in the text
 * (success, warning, danger); everything else is secondary ink. `dot` is the compact form for a dense
 * table cell: the same word.
 */
export function Chip<K extends ChipKind>({ kind, value, reason, className }: ChipProps<K>) {
  const { t } = useT()
  const entry = chipEntry(kind, value)
  const base = entry.labelKey === "" ? String(value) : t(entry.labelKey)
  const label = reason ? `${base}: ${reason}` : base
  const tone = STATUS_KINDS.has(kind) ? (STATUS_TONE[entry.hue] ?? "text-console-ink-2") : "text-console-ink-2"
  return (
    <span
      className={cn(
        "inline-flex max-w-full shrink-0 items-center whitespace-nowrap text-footnote font-semibold",
        tone,
        className,
      )}
    >
      <span className="truncate">{label}</span>
    </span>
  )
}
