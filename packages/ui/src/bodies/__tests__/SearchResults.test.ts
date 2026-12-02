import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { SEARCH_RESULT_CARD_LAYOUT, groupSearchResults } from "../search/searchResultsModel"
import { surfaceSource } from "../../__tests__/sourceGuards"

describe("SearchResults groups", () => {
  it("orders live results as events, reports, then people", () => {
    expect(
      groupSearchResults({
        people: [{ id: "person-1" }],
        events: [{ id: "event-1" }],
        reports: [{ id: "report-1" }],
      }),
    ).toEqual([
      { id: "events", count: 1 },
      { id: "reports", count: 1 },
      { id: "people", count: 1 },
    ])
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

  it("leads with people for a handle-shaped query", () => {
    expect(
      groupSearchResults(
        {
          people: [{ id: "person-1" }],
          events: [{ id: "event-1" }],
          reports: [{ id: "report-1" }],
        },
        "@rosa",
      ).map((group) => group.id),
    ).toEqual(["people", "events", "reports"])
  })

  it("renders results as white cards under the search page's own section headings", () => {
    expect(SEARCH_RESULT_CARD_LAYOUT).toEqual({ gap: 9, radius: 18 })
    const source = readFileSync(new URL("../search/SearchResults.tsx", import.meta.url), "utf8")
    const row = source.match(/\n {2}row: \{([\s\S]*?)\n {2}\},/)?.[1] ?? ""
    expect(row).toMatch(/borderRadius: SEARCH_RESULT_CARD_LAYOUT\.radius,/)
    expect(row).toMatch(/borderWidth: StyleSheet\.hairlineWidth,/)
    expect(row).toMatch(/backgroundColor: t\.colors\.surface,/)
    expect(row).not.toMatch(/borderBottomWidth/)
    expect(source).toMatch(/<EventListCard\b/)
    expect(source).toMatch(/<ReportRowView\b/)
    expect(source).toMatch(/useListCardStyles\(\)/)
    expect(source).toContain("const searchStyles = useSearchStyles()")
    expect(source).toMatch(/style=\{\[searchStyles\.sectionHeader, style\]\}/)
    expect(source).toMatch(/style=\{searchStyles\.sectionTitle\}/)
    expect(source).toMatch(/style=\{item\.first \? styles\.firstHeader : styles\.laterHeader\}/)
    expect(source).toContain("group: { gap: SEARCH_RESULT_CARD_LAYOUT.gap },")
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
  const searchResults = readFileSync(
    new URL("../search/SearchResults.tsx", import.meta.url),
    "utf8",
  )
  const searchBody = surfaceSource("search")
  const reportRow = readFileSync(new URL("../ReportRow.tsx", import.meta.url), "utf8")

  it("draws a ReportRowView, not a hand-rolled MapPin circle with a description subtitle", () => {
    expect(searchResults).toMatch(/<ReportRowView\b/)
    expect(searchResults).not.toMatch(/reportPin/)
    expect(searchResults).not.toMatch(/iconMap\.MapPin/)
    expect(searchResults).not.toMatch(/report\.description/)
  })

  it("passes the place and the distance apart, so a long address cannot truncate the distance away", () => {
    expect(searchResults).toContain("subtitle={place}")
    expect(searchResults).toContain("distance={distance || null}")
    expect(searchResults).toContain("type={report.type}")
    expect(searchResults).toContain("t(reportKindLabelKey(report.category, report.type))")
  })

  /**
   * The press-feedback shape guard. With a card's rounded chrome on a plain wrapper `View` and the Pressable
   * nested inside its gutters, the pressed state paints a square-cornered rectangle inset from the card's
   * corners and the gutters take no touches. The chrome and the press style stay on the ROW's own Pressable,
   * and `overflow: "hidden"` is never the way to reconcile them, because on iOS it clips the card's shadow.
   */
  it("draws the card frame by default and lets the list drop the gap after a group's last card", () => {
    expect(reportRow).toContain('frame = "card"')
    expect(searchResults).not.toMatch(/<ReportRowView\b[^>]*\bframe=/)
    expect(searchResults).toMatch(/divider=\{divider\}/)
    expect(searchResults).toMatch(/divider=\{!item\.last\}/)
    expect(searchResults).not.toMatch(/reportCard:/)
  })

  it("paints the card chrome and its press feedback on one Pressable, with no overflow clip", () => {
    const pressableStyles = reportRow.match(/style=\{\(state\) => \[([\s\S]*?)\]\}/)?.[1] ?? ""
    expect(pressableStyles).toMatch(
      /isCard\s*\?\s*\[cardStyles\.card, divider \? cardStyles\.gap : null\]\s*:\s*divider\s*\?\s*styles\.divider\s*:\s*null/,
    )
    expect(pressableStyles).toMatch(
      /webHover\(state\) \|\| state\.pressed \? \(isCard \? cardStyles\.active : styles\.active\) : null/,
    )
    const listCard = readFileSync(new URL("../listCard.ts", import.meta.url), "utf8")
    const card = listCard.match(/\n {2}card: \{([\s\S]*?)\n {2}\},/)?.[1] ?? ""
    // The card reads the SAME radius SearchResults' person hit reads, and the same hairline + surface chrome,
    // so retuning the search-card family cannot leave the report card behind.
    expect(card).toMatch(/borderRadius: SEARCH_RESULT_CARD_LAYOUT\.radius,/)
    expect(card).toMatch(/borderWidth: StyleSheet\.hairlineWidth,/)
    expect(card).toMatch(/backgroundColor: t\.colors\.surface,/)
    expect(reportRow).not.toMatch(/^\s*overflow:/m)
  })

  it("threads the viewer location into every ReportHitRow call site", () => {
    const callSites = [...searchBody.matchAll(/<ReportHitRow\b[^/]*\/>/g)]
    expect(callSites).toHaveLength(2)
    for (const [tag] of callSites) expect(tag).toMatch(/\bviewer=\{/)
  })
})

/**
 * The leaderboard row is ONE component for two families of surface: the search page and the two host
 * screens (`TopVolunteersCard`). Source guards, because neither half is renderable here: the shared row
 * only holds while `SearchResults.tsx` keeps no copy of it and the shared file keeps the 56pt list
 * geometry every other list row in the app uses.
 */
describe("the leaderboard row lives in its own module", () => {
  const searchResults = readFileSync(
    new URL("../search/SearchResults.tsx", import.meta.url),
    "utf8",
  )
  const leaderboardRow = readFileSync(new URL("../LeaderboardRow.tsx", import.meta.url), "utf8")
  const row = leaderboardRow.match(/\n {2}row: \{([\s\S]*?)\n {2}\},/)?.[1] ?? ""

  it("left SearchResults.tsx entirely, styles included", () => {
    expect(searchResults).not.toMatch(/LeaderboardHitRow|LeaderboardRow/)
    expect(searchResults).not.toMatch(/leaderRank|leaderName|leaderHandle|leaderHours|leaderYouRow/)
    expect(searchResults).not.toMatch(/formatHoursDisplay/)
  })

  it("exports the shared row with the emphasis switch both surfaces need", () => {
    expect(leaderboardRow).toMatch(/export function LeaderboardRow\(/)
    expect(leaderboardRow).toMatch(/emphasis = "accent"/)
    expect(leaderboardRow).toMatch(/emphasis === "ink" \? styles\.leaderHoursInk : null/)
    expect(leaderboardRow).toMatch(/leaderHoursInk: \{ color: t\.colors\.text \}/)
    expect(leaderboardRow).toMatch(/color: t\.colors\.accentText/)
  })

  it("carries the 56pt list geometry and a 40pt avatar, in tokens", () => {
    expect(row).toMatch(/gap: t\.space\["3"\]/)
    expect(row).toMatch(/minHeight: LIST_ROW_MIN_HEIGHT/)
    expect(row).toMatch(/paddingVertical: t\.space\["2"\]/)
    expect(row).toMatch(/paddingHorizontal: t\.space\["4"\]/)
    expect(leaderboardRow).toMatch(/size=\{40\}/)
    expect(leaderboardRow).toMatch(/width: t\.space\["6"\]/)
    expect(leaderboardRow.match(/"#[0-9a-fA-F]{3,8}"/g) ?? []).toHaveLength(0)
  })

  it("keeps the search card chrome off the flat host row", () => {
    expect(leaderboardRow).toMatch(/emphasis === "accent" \? styles\.rowCard : null/)
    expect(row).not.toMatch(/borderRadius|backgroundColor|shadows/)
  })
})
