import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { expectThemeTouchTarget, surfaceSource } from "../../__tests__/sourceGuards"
import { tabRootTitleStyle } from "../../shell/detailHeader"
import { fontFamily } from "../../theme/fontFamily"
import { tokens } from "@civfix/tokens"
import type { Theme } from "../../theme/themes"

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")

const feed = strip(read("../FeedBody.tsx"))
const search = strip(surfaceSource("search"))
const inbox = ["../MessagingListBody.tsx", "../inbox/inboxLayout.ts", "../inbox/ThreadRow.tsx"]
  .map((file) => strip(read(file)))
  .join("\n")
const people = strip(read("../SocialBody.tsx"))
const reports = strip(read("../ReportsBody.tsx"))
const events = strip(read("../EventsBody.tsx"))
const reportFlow = strip(read("../ReportFlowBody.tsx"))

const DETAIL_HEADER_IMPORT = /import \{[^}]*\btabRootTitleStyle\b[^}]*\} from "[./]+\/shell\/detailHeader"/

// A view-root title is title1, reached either through the Text variant or the shared style recipe; never
// a re-typed size.
const TITLE1 = /<Text variant="title1"[^>]*accessibilityRole="header"|tabRootTitleStyle\(t\)/

describe("the tab-root title type is one recipe", () => {
  it.each([
    ["FeedBody", feed],
    ["MessagingListBody", inbox],
    ["SocialBody", people],
    ["EventsBody", events],
    ["ReportsBody", reports],
    ["ReportFlowBody", reportFlow],
  ])("%s draws title1 at its view root", (_name, src) => {
    expect(src).toMatch(TITLE1)
    expect(src).not.toMatch(/fontSize: (28|32),/)
  })

  it("tabRootTitleStyle is the named title1 style in the text ink, nothing re-typed", () => {
    const title1 = { fontFamily: fontFamily.bodyBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 }
    const theme = { fontFamily, type: { title1 }, colors: { text: "ink" } } as unknown as Theme
    expect(tabRootTitleStyle(theme)).toEqual({ ...title1, color: "ink" })
    expect(tokens.type.title1).toEqual({ size: 28, line: 34, weight: 700, tracking: -0.4 })
  })

  it("SearchBody layers the recipe over its portrait title instead of forking a second one", () => {
    expect(search).toMatch(DETAIL_HEADER_IMPORT)
    expect(search).toMatch(/titleTabRoot: tabRootTitleStyle\(t\),/)
    expect(search).toContain("[styles.title, styles.titleTabRoot]")
    expect(search).toMatch(/title: \{[\s\S]{0,160}?\.\.\.t\.type\.title1/)
  })
})

describe("every tab-root title is a HEADING, not just large text", () => {
  it.each([
    ["FeedBody", feed],
    ["SearchBody", search],
    ["MessagingListBody", inbox],
    ["SocialBody", people],
    ["ReportsBody", reports],
    ["EventsBody", events],
  ])("%s names its view-root title with accessibilityRole=header", (_name, src) => {
    expect(src).toContain('accessibilityRole="header"')
  })
})

describe("the tab-root title row is one box", () => {
  it("FeedBody's header row is the reference: exactly the header control it carries", () => {
    expect(feed).toMatch(/header: \{[^}]*alignItems: "center"[^}]*minHeight: HEADER_CONTROL_SIZE/)
  })

  it.each([
    ["SearchBody", search],
    ["MessagingListBody", inbox],
  ])("%s carries the same header control, so its row is the same box", (_name, src) => {
    expect(src).toMatch(/alignItems: "center",[\s\S]{0,120}?minHeight: HEADER_CONTROL_SIZE/)
    expect(src).toContain("HeaderProfileButton")
  })

  it.each([
    ["SocialBody", people],
    ["ReportsBody", reports],
    ["EventsBody", events],
  ])("%s carries no header control, so its row keeps the bare 44pt minimum", (_name, src) => {
    expect(src).toMatch(/alignItems: "center",[\s\S]{0,120}?minHeight: (?:44|MIN_TOUCH_TARGET)/)
    expect(src).not.toContain("HeaderProfileButton")
  })
})

describe("the title is inset with the rows, not past them", () => {
  it("the inbox header shares ONE inset with the rows, on both layouts", () => {
    expect(inbox).toMatch(/const ROW_GUTTER = space\["4"\]/)
    expect(inbox).toMatch(/headerInset: \{ paddingHorizontal: ROW_GUTTER \}/)
    expect(inbox).toMatch(/row: \{[\s\S]{0,240}?paddingHorizontal: ROW_GUTTER/)
    expect(inbox).toContain("<View style={styles.headerInset} onTouchStart={dismissSwipe}>")
    expect(inbox).not.toMatch(/content: \{[^}]*paddingHorizontal/)
    expect(inbox).not.toContain("headerCompactInset")
    expect(inbox).not.toMatch(/header: \{[^}]*marginHorizontal/)
  })
})

describe("every view root starts on the same rule", () => {
  it.each([
    ["SearchBody", search, /paddingTop: t\.space\["4"\]/],
    ["MessagingListBody", inbox, /contentExpanded: \{ paddingTop: t\.space\["4"\] \}/],
    ["SocialBody", people, /minHeight: MIN_TOUCH_TARGET,\s*marginTop: t\.space\["4"\]/],
    ["ReportsBody", reports, /minHeight: MIN_TOUCH_TARGET,\s*marginTop: t\.space\["4"\]/],
    ["EventsBody", events, /minHeight: MIN_TOUCH_TARGET,\s*marginTop: t\.space\["4"\]/],
  ])("%s opens its first line one 16pt step below the card edge", (_name, src, re) => {
    expect(src).toMatch(re)
    if (re.source.includes("MIN_TOUCH_TARGET")) expect(expectThemeTouchTarget(src)).toBe(44)
  })
})

describe("title first, then the surface's own field", () => {
  it("ReportsBody no longer renders its filter above its own title", () => {
    const header = reports.match(/ListHeaderComponent=\{[\s\S]*?\n {6}\}/)?.[0]
    expect(header, "the ListHeaderComponent block must still be findable").toBeTruthy()
    expect(header!.indexOf("ReportsHeader")).toBeLessThan(header!.indexOf("<ListSearchField"))
  })

  it("SocialBody and EventsBody keep the same order", () => {
    const social = people.match(/ListHeaderComponent=\{[\s\S]*?\n {6}\}/)?.[0]
    expect(social).toBeTruthy()
    expect(social!.indexOf("PeopleHeader")).toBeLessThan(social!.indexOf("<ListSearchField"))
    const from = events.indexOf("function EventsHeader(")
    const to = events.indexOf("const useStyles = makeThemedStyles(")
    expect(from, "EventsHeader must still be a top-level function here").toBeGreaterThan(0)
    const head = events.slice(from, to)
    expect(head.indexOf("showTitle ?")).toBeGreaterThan(-1)
    expect(head.indexOf("showTitle ?")).toBeLessThan(head.indexOf("showSearch ?"))
  })
})

describe("every view root names itself, and only at a view root", () => {
  it("EventsBody titles the events root, the surface the rail deliberately lights no lozenge for", () => {
    expect(events).toContain("useNavStore((s) => s.stack.length === 0)")
    expect(events).toMatch(/showTitle=\{layout === "expanded" && atViewRoot\}/)
    expect(events).toContain('tNav("title.cleanups")')
  })

  it.each([
    ["SocialBody", people],
    ["ReportsBody", reports],
  ])("%s keeps its own view-root gate", (_name, src) => {
    expect(src).toContain("useNavStore((s) => s.stack.length === 0)")
  })
})

describe("portrait keeps its own rhythms", () => {
  it("ReportsBody draws its compact section label in title2, one step under the expanded title1", () => {
    expect(reports).toContain("expanded ? styles.title : styles.sectionTitle")
    const viaVariant = /<Text variant="title2"\s+style=\{expanded \? styles\.title : styles\.sectionTitle\}/.test(reports)
    const viaStyle = /sectionTitle: \{[\s\S]{0,160}?\.\.\.t\.type\.title2/.test(reports)
    expect(viaVariant || viaStyle).toBe(true)
    expect(reports).not.toMatch(/sectionTitle: \{[^}]*fontSize/)
  })

  it("the landscape-only surfaces are all gated on the layout mode, never on a width literal", () => {
    for (const src of [search, inbox, people, reports, events]) {
      expect(src).toMatch(/useLayoutMode\(\)/)
    }
  })
})
