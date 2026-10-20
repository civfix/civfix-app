/**
 * The resting search page's previews: reports near the viewer, events nearby, people to follow.
 *
 * Deterministic: the caller passes `now` (never read the clock here) and the resolved viewer
 * location, so the assembly is unit-testable and stable across a render pass. Ranking reuses
 * `eventBlendScore` (the EventsBody "In your area" blend): server `dist` when present, else a
 * haversine fallback from the viewer location; without a location the blend degrades to soonest-first.
 *
 * Gating rules:
 *   - People is AUTH-GATED (the endpoint is too): signed out means an empty section.
 *   - Reports is LOCATION-GATED: proximity is meaningless without a viewer point, so no location means an
 *     empty section (the pins hook returns [] without a point anyway; this makes the invariant testable).
 *   - Events render with or without a location (the upcoming list is global; the blend degrades).
 *
 * Three of each: a preview long enough to show the area is alive and short enough that all three
 * sections start within two phone screens; "See all" leads to the full map or events list.
 */
import { haversineMeters, type LatLng } from "@civfix/contract"
import { eventBlendScore } from "./eventBlendScore"

export const SUGGESTED_PEOPLE_LIMIT = 3
export const SUGGESTED_EVENTS_LIMIT = 3
export const NEARBY_REPORTS_LIMIT = 3

/** The minimal event shape the blend needs (CleanupDTO satisfies it). */
export interface SuggestEventLike {
  id: string
  scheduledAt: string
  lat: number
  lng: number
  /** Server-computed meters from the viewer, when the query was location-biased. */
  dist?: number | null
}

export interface SearchSuggestions<C, P, R> {
  people: P[]
  events: C[]
  reports: R[]
}

export function assembleSearchSuggestions<
  C extends SuggestEventLike,
  P extends { id: string },
  R extends { id: string; lat: number; lng: number },
>({
  cleanups,
  pins,
  people,
  location,
  signedIn,
  now,
}: {
  cleanups: readonly C[]
  pins: readonly R[]
  people: readonly P[]
  location: LatLng | null
  signedIn: boolean
  now: Date
}): SearchSuggestions<C, P, R> {
  const events = cleanups
    .map((c) => {
      const meters = location ? (c.dist ?? haversineMeters(location, { lat: c.lat, lng: c.lng })) : null
      return { c, score: eventBlendScore(meters, c.scheduledAt, now) }
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, SUGGESTED_EVENTS_LIMIT)
    .map((x) => x.c)

  return {
    people: signedIn ? people.slice(0, SUGGESTED_PEOPLE_LIMIT) : [],
    events,
    // "Near you" is a promise about order: the server's pin order is not by distance.
    reports: location
      ? pins
          .map((pin) => ({ pin, meters: haversineMeters(location, { lat: pin.lat, lng: pin.lng }) }))
          .sort((a, b) => a.meters - b.meters)
          .slice(0, NEARBY_REPORTS_LIMIT)
          .map((x) => x.pin)
      : [],
  }
}
