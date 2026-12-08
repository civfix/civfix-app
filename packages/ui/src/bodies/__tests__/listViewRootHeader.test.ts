import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { expectThemeTouchTarget, surfaceSource } from "../../__tests__/sourceGuards"
import { tabRootTitleStyle } from "../../shell/detailHeader"
import { fontFamily } from "../../theme/fontFamily"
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

const DETAIL_HEADER_IMPORT =
  /import \{[^}]*\btabRootTitleStyle\b[^}]*\} from "[./]+\/shell\/detailHeader"/

describe("the tab-root title type is one recipe", () => {
  it.each([
    ["FeedBody", feed, /heading: tabRootTitleStyle\(t\),/],
    ["MessagingListBody", inbox, /heading: tabRootTitleStyle\(t\),/],
    ["SocialBody", people, /title: tabRootTitleStyle\(t\),/],
    ["EventsBody", events, /rootTitle: tabRootTitleStyle\(t\),/],
  ])("%s draws the same 32/800 title at its view root", (_name, src, re) => {
    expect(src).toMatch(DETAIL_HEADER_IMPORT)
    expect(src).toMatch(re)
    expect(src).not.toMatch(/fontSize: 32,\s*lineHeight: 39/)
  })

  it("tabRootTitleStyle is the same recipe: Hanken 800, 32/39, tracking -0.5", () => {
    const theme = { fontFamily, colors: { text: "ink" } } as unknown as Theme
    expect(tabRootTitleStyle(theme)).toEqual({
      fontFamily: theme.fontFamily.bodyExtraBold,
      fontSize: 32,
      lineHeight: 39,
      letterSpacing: -0.5,
      color: "ink",
    })
  })

  it("ReportFlowBody draws its view-root title from tabRootTitleStyle", () => {
    expect(reportFlow).toMatch(/headerTitleRoot: \{ \.\.\.tabRootTitleStyle\(t\), flex: 1 \}/)
  })

  it("SearchBody layers the recipe over its portrait title instead of forking a second one", () => {
    expect(search).toMatch(DETAIL_HEADER_IMPORT)
    expect(search).toMatch(/titleTabRoot: tabRootTitleStyle\(t\),/)
    expect(search).toContain("[styles.title, styles.titleTabRoot]")
    expect(search).toMatch(/title: \{[\s\S]{0,160}?fontFamily: t\.fontFamily\.displayBold/)
  })
})

describe("every tab-root title is a HEADING, not just 32pt text", () => {
  it.each([
    ["FeedBody", feed],
    ["SearchBody", search],
    ["MessagingListBody", inbox],
    ["SocialBody", people],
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
    ["EventsBody", events],
  ])("%s carries no header control, so its row keeps the bare 44pt minimum", (_name, src) => {
    expect(src).toMatch(/alignItems: "center",[\s\S]{0,120}?minHeight: (?:44|MIN_TOUCH_TARGET)/)
    expect(src).not.toContain("HeaderProfileButton")
  })

  it("ReportsBody is not a tab root: it opens from the profile in the one detail toolbar", () => {
    expect(reports).toMatch(/<DetailBodyHeader\b[\s\S]{0,240}?backLabel=\{t\("back_to_profile"\)\}/)
    expect(reports).toContain('compactTitle="heading"')
    expect(reports).toContain('navigateTo({ kind: "profile" }, layout)')
    expect(reports).not.toContain("HeaderProfileButton")
    expect(reports).not.toContain("tabRootTitleStyle")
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

describe("a view root and a stacked panel start on the same rule", () => {
  it.each([
    ["SearchBody", search, /paddingTop: 14/],
    ["MessagingListBody", inbox, /contentExpanded: \{ paddingTop: 14 \}/],
    ["SocialBody", people, /minHeight: MIN_TOUCH_TARGET,\s*marginTop: 14/],
    ["EventsBody", events, /minHeight: MIN_TOUCH_TARGET,\s*marginTop: 14/],
  ])("%s opens its first line 14 below the card edge", (_name, src, re) => {
    expect(src).toMatch(re)
    if (re.source.includes("MIN_TOUCH_TARGET")) expect(expectThemeTouchTarget(src)).toBe(44)
  })
})

describe("title first, then the surface's own field", () => {
  it("ReportsBody draws its toolbar above the list, so the filter is never above the title", () => {
    const header = reports.match(/ListHeaderComponent=\{[\s\S]*?\n {6}\}/)?.[0]
    expect(header, "the ListHeaderComponent block must still be findable").toBeTruthy()
    expect(header).toContain("<ListSearchField")
    expect(header).not.toContain("ReportsHeader")
    expect(reports).toMatch(/<ReportsHeader \/>\s*\{list\}/)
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
  it("ReportsBody draws the same detail toolbar in both layouts, and only at its view root", () => {
    expect(reports).toMatch(/function ReportsHeader\(\) \{/)
    expect(reports).toContain("if (!atViewRoot) return list")
    expect(reports).not.toContain("sectionTitle")
  })

  it("the landscape-only surfaces are all gated on the layout mode, never on a width literal", () => {
    for (const src of [search, inbox, people, reports, events]) {
      expect(src).toMatch(/useLayoutMode\(\)/)
    }
  })
})
