import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { groupSearchResults } from "../search/searchResultsModel"
import { surfaceSource } from "../../__tests__/sourceGuards"

describe("SearchResults groups", () => {
  it("orders live results as reports, events, then people", () => {
    expect(
      groupSearchResults({
        people: [{ id: "person-1" }],
        events: [{ id: "event-1" }],
        reports: [{ id: "report-1" }],
      }),
    ).toEqual([
      { id: "reports", count: 1 },
      { id: "events", count: 1 },
      { id: "people", count: 1 },
    ])
  })

  it("leads with people for a handle-shaped query", () => {
    expect(
      groupSearchResults(
        { people: [{ id: "person-1" }], events: [{ id: "event-1" }], reports: [{ id: "report-1" }] },
        "@rosa",
      ).map((group) => group.id),
    ).toEqual(["people", "reports", "events"])
  })

  it("omits empty groups so an active search has no blank headings", () => {
    expect(
      groupSearchResults({
        people: [],
        events: [{ id: "event-1" }],
        reports: [],
      }),
    ).toEqual([{ id: "events", count: 1 }])
  })

  it("renders results as flat rows under shared section headers, not as rounded cards", () => {
    const source = readFileSync(new URL("../search/SearchResults.tsx", import.meta.url), "utf8")
    expect(source).toMatch(/<SectionHeader\b/)
    expect(source).not.toMatch(/SEARCH_RESULT_CARD_LAYOUT/)
    expect(source).not.toMatch(/borderRadius/)
    expect(source).not.toMatch(/RsvpPill/)
    expect(source).toMatch(/<EventRowView\b/)
    expect(source).toMatch(/<PersonRow\b/)
  })
})

/**
 * Source-text guards, the house pattern for a component invariant in a package with no RN renderer (see
 * SearchBody.test.ts, which guards its top-anchored layout the same way). These pin two invariants a
 * future edit could silently undo: the row is the SHARED ReportRowView rather than a
 * re-hand-rolled pin glyph with a description subtitle, and the viewer location is threaded from EVERY
 * call site (a new third call site that forgets `viewer` reds on the length assertion, not just on tsc).
 */
describe("report hits render through the shared ReportRowView", () => {
  const searchResults = readFileSync(new URL("../search/SearchResults.tsx", import.meta.url), "utf8")
  const searchBody = surfaceSource("search")
  const reportRow = readFileSync(new URL("../ReportRow.tsx", import.meta.url), "utf8")

  it("draws a ReportRowView, not a hand-rolled MapPin circle with a description subtitle", () => {
    expect(searchResults).toMatch(/<ReportRowView\b/)
    expect(searchResults).not.toMatch(/reportPin/)
    expect(searchResults).not.toMatch(/iconMap\.MapPin/)
    expect(searchResults).not.toMatch(/report\.description/)
  })

  it("draws the flat list face (no card) and lets the list drop the last divider of a group", () => {
    expect(searchResults).not.toMatch(/<ReportRowView\b[^>]*\bcard\b/)
    expect(searchResults).toMatch(/divider=\{divider\}/)
    expect(searchResults).toMatch(/divider=\{!item\.last\}/)
  })

  it("paints the card chrome and its press feedback on one Pressable, with no overflow clip", () => {
    const pressableStyles = reportRow.match(/style=\{\(state\) => \[([\s\S]*?)\]\}/)?.[1] ?? ""
    expect(pressableStyles).toMatch(/\bframe\b/)
    expect(reportRow).toMatch(/const frame = \[styles\.row, card \? styles\.card : divider \? styles\.divider : null/)
    expect(pressableStyles).toMatch(/webHover\(state\) \|\| state\.pressed\) \? styles\.active : null/)
    const card = reportRow.match(/\n {2}card: \{([\s\S]*?)\n {2}\},/)?.[1] ?? ""
    // The one card radius of the foundations, with a hairline and the surface fill.
    expect(card).toMatch(/borderRadius: t\.radius\.lg,/)
    expect(card).toMatch(/borderWidth: StyleSheet\.hairlineWidth,/)
    expect(card).toMatch(/backgroundColor: t\.colors\.surface,/)
    expect(card).toMatch(/paddingHorizontal: t\.space\["3"\]/)
    expect(reportRow).not.toMatch(/^\s*overflow:/m)
    expect(reportRow).toMatch(/active: \{\s*backgroundColor: t\.colors\.fill,/)
  })

  it("threads the viewer location into every ReportHitRow call site", () => {
    const callSites = [...searchBody.matchAll(/<ReportHitRow\b[^/]*\/>/g)]
    expect(callSites).toHaveLength(2)
    for (const [tag] of callSites) expect(tag).toMatch(/\bviewer=\{/)
  })
})

/**
 * The leaderboard row is ONE component for the leaderboard page and the two host screens
 * (`TopVolunteersCard`), drawn on the shared person row: rank before the avatar, hours as the one trailing
 * value. Source guards, because neither half is renderable here.
 */
describe("the leaderboard row lives in its own module, on the shared person row", () => {
  const searchResults = readFileSync(new URL("../search/SearchResults.tsx", import.meta.url), "utf8")
  const leaderboardRow = readFileSync(new URL("../LeaderboardRow.tsx", import.meta.url), "utf8")

  it("left SearchResults.tsx entirely, styles included", () => {
    expect(searchResults).not.toMatch(/LeaderboardHitRow|LeaderboardRow/)
    expect(searchResults).not.toMatch(/leaderRank|leaderName|leaderHandle|leaderHours|leaderYouRow/)
    expect(searchResults).not.toMatch(/formatHoursDisplay/)
  })

  it("renders PersonRow with the rank as leading and the hours as the trailing value", () => {
    expect(leaderboardRow).toMatch(/export function LeaderboardRow\(/)
    expect(leaderboardRow).toMatch(/<PersonRow\b/)
    expect(leaderboardRow).toMatch(/leading=\{/)
    expect(leaderboardRow).toMatch(/trailing=\{/)
    expect(leaderboardRow).toMatch(/numeric/)
    expect(leaderboardRow).toMatch(/width: t\.space\["6"\]/)
    expect(leaderboardRow.match(/"#[0-9a-fA-F]{3,8}"/g) ?? []).toHaveLength(0)
  })

  it("names the viewer's own row You instead of tinting it", () => {
    expect(leaderboardRow).toMatch(/you \? t\("row\.you"\) : entry\.name/)
    expect(leaderboardRow).not.toMatch(/borderRadius|shadows|rowCard/)
  })
})
