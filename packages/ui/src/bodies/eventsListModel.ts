import type { CleanupDTO } from "@civfix/contract"
import { eventBlendScore } from "./eventBlendScore"

export type EventsListSection = "yours" | "near" | "upcoming"

export type EventsListRow =
  | { kind: "header"; key: string; title: string; first: boolean }
  | { kind: "event"; key: string; cleanup: CleanupDTO; section: EventsListSection; last: boolean }

export interface EventsListInput {
  upcoming: readonly CleanupDTO[]
  yours: readonly CleanupDTO[]
  /** Lower-cased, trimmed search text; empty for no search. */
  query: string
  metersFrom: (cleanup: CleanupDTO) => number | null
  now: Date
  titles: Record<EventsListSection, string>
  /** Whether the viewer's location is known: only then is the second section ordered by distance. */
  located: boolean
}

export function matchesEventQuery(cleanup: CleanupDTO, query: string): boolean {
  if (!query) return true
  return (
    cleanup.title.toLowerCase().includes(query) ||
    (cleanup.address ?? "").toLowerCase().includes(query) ||
    (cleanup.description ?? "").toLowerCase().includes(query)
  )
}

const bySchedule = (a: CleanupDTO, b: CleanupDTO) => a.scheduledAt.localeCompare(b.scheduledAt)

/**
 * The Events tab as two dated lists: the viewer's own events first (what they already committed to), then
 * everything else, nearest-and-soonest first when the viewer's location is known and by date otherwise.
 * A section is named only when there are two (F-S2): a visitor's single list needs no heading.
 */
export function eventsListSections(input: EventsListInput): EventsListRow[] {
  const yours = input.yours.filter((c) => matchesEventQuery(c, input.query)).slice().sort(bySchedule)
  const yourIds = new Set(yours.map((c) => c.id))
  const restSection: EventsListSection = input.located ? "near" : "upcoming"
  const rest = input.upcoming
    .filter((c) => !yourIds.has(c.id) && matchesEventQuery(c, input.query))
    .map((c) => ({ c, score: input.located ? eventBlendScore(input.metersFrom(c), c.scheduledAt, input.now) : 0 }))
    .sort((a, b) => (input.located ? a.score - b.score : bySchedule(a.c, b.c)))
    .map((x) => x.c)

  const named = yours.length > 0 && rest.length > 0
  const out: EventsListRow[] = []
  const push = (section: EventsListSection, list: readonly CleanupDTO[]) => {
    if (list.length === 0) return
    if (named) out.push({ kind: "header", key: `h-${section}`, title: input.titles[section], first: out.length === 0 })
    list.forEach((cleanup, i) =>
      out.push({ kind: "event", key: `${section}-${cleanup.id}`, cleanup, section, last: i === list.length - 1 }),
    )
  }
  push("yours", yours)
  push(restSection, rest)
  return out
}
