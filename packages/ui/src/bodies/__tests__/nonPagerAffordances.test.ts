import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { surfaceSource } from "../../__tests__/sourceGuards"

const read = (relative: string): string => readFileSync(new URL(relative, import.meta.url), "utf8")

const PROFILE_EVENTS = read("../profile/ProfileEventsSection.tsx")
const SECTION_STYLES = read("../profile/sectionStyles.ts")
const PERSON_DETAIL = surfaceSource("personDetail")
const EVENT_HOURS = read("../EventHoursBlock.tsx")
const PERSON_ROW = read("../../primitives/PersonRow.tsx")

function styleBlock(source: string, name: string): string {
  const start = source.indexOf(`  ${name}: {`)
  expect(start, name).toBeGreaterThan(-1)
  return source.slice(start, source.indexOf("\n  },", start))
}

describe("the pill's ink separates a pager from an affordance that is not one", () => {
  it("offers a link-ink variant alongside the secondary-ink pager text", () => {
    expect(styleBlock(SECTION_STYLES, "loadMoreText")).toMatch(/color: t\.colors\.text2/)
    expect(styleBlock(SECTION_STYLES, "loadMoreAccentText")).toMatch(/color: t\.colors\.actionText,/)
    expect(styleBlock(SECTION_STYLES, "loadMoreError")).toMatch(/color: t\.colors\.danger/)
  })

  it("renames a failed page's pager to Try again and paints its error line in danger ink", () => {
    expect(PROFILE_EVENTS).toContain('more.isRetry ? t("events.load_more_retry") : t("events.load_more")')
    expect(PROFILE_EVENTS).toMatch(/color=\{th\.colors\.danger\}[\s\S]{0,120}t\("events\.load_more_error"\)/)
  })

  it("draws the profile pagers as the shared secondary Button", () => {
    expect(PERSON_DETAIL).not.toContain("sectionStyles")
    expect(PERSON_DETAIL).toMatch(/<Button\b[\s\S]{0,200}variant="secondary"[\s\S]{0,80}size="compact"[\s\S]{0,80}loading=\{loadingMore\}/)
  })
})

describe("the credited-hours receipt is readable, not clipped", () => {
  it("lets the shift + time-range sentence wrap instead of clamping it to one line", () => {
    const at = EVENT_HOURS.indexOf('t("receipt.shift", vars)')
    expect(at).toBeGreaterThan(-1)
    expect(EVENT_HOURS.slice(at - 200, at + 200)).not.toContain("numberOfLines")
  })

  // The hours rows moved onto the shared PersonRow (00587813), which owns the one-line name clamp.
  it("keeps the one-line clamp on the affiliation row's person name", () => {
    expect(EVENT_HOURS).toContain("<PersonRow key={entry.userId} person={attendee} nameLabel={name} trailing={hours} />")
    const at = PERSON_ROW.indexOf("{nameLabel ?? person.name}")
    expect(at).toBeGreaterThan(-1)
    expect(PERSON_ROW.slice(at - 120, at)).toContain("numberOfLines={1}")
  })
})
