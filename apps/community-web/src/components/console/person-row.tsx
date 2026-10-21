"use client"

import { useState } from "react"
import type { ReactNode } from "react"
import { avatarColor, monogram } from "@civfix/contract"

import { cn } from "@/lib/utils"

export interface ConsolePerson {
  id: string
  name: string
  handle?: string | null
  avatarUrl?: string | null
  avatar?: readonly [string, string] | null
}

/** The app's `Avatar` in DOM: the photo, or the monogram on the person's stable colour. */
export function ConsoleAvatar({ person, size = 40 }: { person: ConsolePerson; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null)
  const photo = person.avatarUrl && failed !== person.avatarUrl ? person.avatarUrl : null
  const color = person.avatar?.[0] ?? avatarColor(person.id || person.name)
  return (
    <span
      aria-hidden
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white"
      style={{ width: size, height: size, backgroundColor: color, fontSize: size * 0.42 }}
    >
      {monogram(person.name)}
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- static export: next/image cannot optimize
        <img
          src={photo}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailed(person.avatarUrl ?? null)}
        />
      ) : null}
    </span>
  )
}

/**
 * The app's `PersonRow` for the console: the avatar, the name, then one footnote line that starts with the
 * @handle and carries the row's facts ("@reviewer · Host, joined Oct 18, 2026"), a trailing control at
 * the edge. One face for a person on both surfaces.
 */
export function ConsolePersonRow({
  person,
  meta,
  trailing,
  className,
}: {
  person: ConsolePerson
  meta?: string | null
  trailing?: ReactNode
  className?: string
}) {
  const line = [person.handle ? `@${person.handle}` : null, meta ?? null].filter(Boolean).join(" · ")
  return (
    <div className={cn("flex min-h-16 items-center gap-token-3 border-b border-console-line py-token-3 last:border-b-0", className)}>
      <ConsoleAvatar person={person} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-headline font-semibold text-console-ink">{person.name}</span>
        {line ? <span className="truncate text-footnote text-console-ink-2">{line}</span> : null}
      </span>
      {trailing ? <span className="flex shrink-0 items-center gap-token-2">{trailing}</span> : null}
    </div>
  )
}
