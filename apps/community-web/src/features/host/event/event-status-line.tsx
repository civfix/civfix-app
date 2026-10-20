"use client"

import type { CleanupDTO } from "@civfix/contract"
import { useT } from "@civfix/ui/i18n"

import { Chip } from "@/components/console/chips/chip"

/**
 * The event header's one line, in the event page's words: its lifecycle as a status word, when it is, and
 * only the settings that differ from the usual (a hidden event, sign-ups not open), each once.
 */
export function EventStatusLine({ event, whenLabel }: { event: CleanupDTO; whenLabel: string }) {
  const { t } = useT("host-event")
  const parts: string[] = [whenLabel]
  if (event.visibility !== "public") parts.push(t(`header.visibility_${event.visibility}`))
  if (event.registrationState && event.registrationState !== "open") {
    parts.push(t(`header.registration_${event.registrationState}`))
  }
  return (
    <span className="flex flex-wrap items-center gap-x-1 text-footnote text-console-ink-2">
      <Chip kind="event-status" value={event.status} />
      {parts.map((part) => (
        <span key={part}>{`· ${part}`}</span>
      ))}
    </span>
  )
}
