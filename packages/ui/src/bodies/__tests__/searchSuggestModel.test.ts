import { describe, expect, it } from "vitest"
import {
  NEARBY_REPORTS_LIMIT,
  SUGGESTED_EVENTS_LIMIT,
  SUGGESTED_PEOPLE_LIMIT,
  assembleSearchSuggestions,
} from "../searchSuggestModel"

const NOW = new Date("2026-07-21T12:00:00Z")

/** An event `hoursOut` hours from NOW at the given coords (no server `dist`). */
function event(id: string, hoursOut: number, lat = 34.05, lng = -118.24, dist?: number | null) {
  return {
    id,
    scheduledAt: new Date(NOW.getTime() + hoursOut * 3_600_000).toISOString(),
    lat,
    lng,
    dist,
  }
}

const HERE = { lat: 34.05, lng: -118.24 }

/** `n` pins at the viewer's point, farther out the higher the index. */
function pins(n: number) {
  return Array.from({ length: n }, (_, i) => ({ id: `r${i}`, lat: HERE.lat + i * 0.001, lng: HERE.lng }))
}

function people(n: number) {
  return Array.from({ length: n }, (_, i) => ({ id: `p${i}` }))
}

describe("assembleSearchSuggestions", () => {
  it("returns empty sections for empty inputs", () => {
    const out = assembleSearchSuggestions({
      cleanups: [],
      pins: [],
      people: [],
      location: HERE,
      signedIn: true,
      now: NOW,
    })
    expect(out).toEqual({ people: [], events: [], reports: [] })
  })

  it("caps suggested people at the section limit", () => {
    const out = assembleSearchSuggestions({
      cleanups: [],
      pins: [],
      people: people(12),
      location: null,
      signedIn: true,
      now: NOW,
    })
    expect(out.people).toHaveLength(SUGGESTED_PEOPLE_LIMIT)
    expect(out.people[0]!.id).toBe("p0")
  })

  it("hides suggested people entirely when signed out", () => {
    const out = assembleSearchSuggestions({
      cleanups: [],
      pins: [],
      people: people(3),
      location: HERE,
      signedIn: false,
      now: NOW,
    })
    expect(out.people).toEqual([])
  })

  it("ranks events by the near+soon blend (a nearby soon event beats a far soon one)", () => {
    // "far" is ~80 km north (~10 distance units at 8 km/unit), so even though it is a touch sooner,
    // the nearby event must outrank it.
    const near = event("near", 48)
    const far = event("far", 24, 34.77, -118.24)
    const out = assembleSearchSuggestions({
      cleanups: [far, near],
      pins: [],
      people: [],
      location: HERE,
      signedIn: true,
      now: NOW,
    })
    expect(out.events.map((e) => e.id)).toEqual(["near", "far"])
  })

  it("prefers the server-computed dist over the haversine fallback", () => {
    // Same coords, but the server says "a" is 40 km out while "b" is adjacent: b must win.
    const a = event("a", 24, HERE.lat, HERE.lng, 40_000)
    const b = event("b", 24, HERE.lat, HERE.lng, 100)
    const out = assembleSearchSuggestions({
      cleanups: [a, b],
      pins: [],
      people: [],
      location: HERE,
      signedIn: true,
      now: NOW,
    })
    expect(out.events.map((e) => e.id)).toEqual(["b", "a"])
  })

  it("degrades to soonest-first without a location", () => {
    const out = assembleSearchSuggestions({
      cleanups: [event("later", 72, 34.77, -118.24), event("sooner", 6)],
      pins: [],
      people: [],
      location: null,
      signedIn: false,
      now: NOW,
    })
    expect(out.events.map((e) => e.id)).toEqual(["sooner", "later"])
  })

  it("caps events at the section limit", () => {
    const cleanups = Array.from({ length: 9 }, (_, i) => event(`e${i}`, i + 1))
    const out = assembleSearchSuggestions({
      cleanups,
      pins: [],
      people: [],
      location: HERE,
      signedIn: true,
      now: NOW,
    })
    expect(out.events).toHaveLength(SUGGESTED_EVENTS_LIMIT)
    // Soonest-first (all equidistant), so the first three by lead time.
    expect(out.events.map((e) => e.id)).toEqual(["e0", "e1", "e2"])
  })

  it("orders nearby reports by distance from the viewer, nearest first, whatever order the server sent", () => {
    const at = (id: string, dLat: number) => ({ id, lat: HERE.lat + dLat, lng: HERE.lng })
    const out = assembleSearchSuggestions({
      cleanups: [],
      pins: [at("far", 0.03), at("mid", 0.02), at("near", 0.001), at("farthest", 0.05)],
      people: [],
      location: HERE,
      signedIn: false,
      now: NOW,
    })
    expect(out.reports.map((r) => r.id)).toEqual(["near", "mid", "far"])
  })

  it("caps nearby reports at the section limit", () => {
    const out = assembleSearchSuggestions({
      cleanups: [],
      pins: pins(7),
      people: [],
      location: HERE,
      signedIn: false,
      now: NOW,
    })
    expect(out.reports).toHaveLength(NEARBY_REPORTS_LIMIT)
    expect(out.reports[0]!.id).toBe("r0")
  })

  it("shows no nearby reports without a location (proximity is meaningless)", () => {
    const out = assembleSearchSuggestions({
      cleanups: [],
      pins: pins(3),
      people: [],
      location: null,
      signedIn: true,
      now: NOW,
    })
    expect(out.reports).toEqual([])
  })

  it("previews three of each, so all three sections start within two phone screens", () => {
    expect([SUGGESTED_PEOPLE_LIMIT, SUGGESTED_EVENTS_LIMIT, NEARBY_REPORTS_LIMIT]).toEqual([3, 3, 3])
  })
})
