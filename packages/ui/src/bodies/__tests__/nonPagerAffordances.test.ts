import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { surfaceSource } from "../../__tests__/sourceGuards"

const read = (relative: string): string => readFileSync(new URL(relative, import.meta.url), "utf8")

const POST_DETAIL = read("../PostDetailBody.tsx")
const PROFILE_EVENTS = read("../profile/ProfileEventsSection.tsx")
const SECTION_STYLES = read("../profile/sectionStyles.ts")
const SAVED_POSTS = read("../SavedPostsBody.tsx")
const PERSON_DETAIL = surfaceSource("personDetail")
const EVENT_HOURS = read("../EventHoursBlock.tsx")

function styleBlock(source: string, name: string): string {
  const start = source.indexOf(`  ${name}: {`)
  expect(start, name).toBeGreaterThan(-1)
  return source.slice(start, source.indexOf("\n  },", start))
}

describe("the pill's ink separates a pager from an affordance that is not one", () => {
  it("offers a full-ink variant alongside the secondary-ink pager text", () => {
    expect(styleBlock(SECTION_STYLES, "loadMoreText")).toMatch(/color: t\.colors\.text2/)
    expect(styleBlock(SECTION_STYLES, "loadMoreAccentText")).toMatch(/color: t\.colors\.text,/)
    expect(styleBlock(SECTION_STYLES, "loadMoreError")).toMatch(/color: t\.colors\.danger/)
  })

  it("paints View conversation - the only way into a thread - in full ink, not pager grey", () => {
    expect(POST_DETAIL).toContain("sectionStyles.loadMoreAccentText")
    expect(POST_DETAIL).not.toContain("sectionStyles.loadMoreText")
    expect(POST_DETAIL).toContain("sectionStyles.loadMore,")
  })

  it("renames a failed page's pager to Try again and paints its error line in danger ink", () => {
    expect(PROFILE_EVENTS).toContain('more.isRetry ? t("events.load_more_retry") : t("events.load_more")')
    expect(PROFILE_EVENTS).toMatch(/color=\{th\.colors\.danger\}[\s\S]{0,120}t\("events\.load_more_error"\)/)
  })

  it("keeps the muted pill on the saved list, and draws the profile pagers as the shared secondary Button", () => {
    expect(SAVED_POSTS).toContain("sectionStyles.loadMoreText")
    expect(SAVED_POSTS).not.toContain("sectionStyles.loadMoreAccentText")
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

  it("keeps the one-line clamp on the affiliation row's person name", () => {
    const at = EVENT_HOURS.indexOf("styles.personName")
    expect(at).toBeGreaterThan(-1)
    expect(EVENT_HOURS.slice(at, at + 60)).toContain("numberOfLines={1}")
  })
})
