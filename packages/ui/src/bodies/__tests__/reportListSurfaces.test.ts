/**
 * Source guards for the report lists drawn on the one report row (the house pattern for a component
 * invariant in a package whose node tests cannot render react-native).
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const reportsBody = strip(read("../ReportsBody.tsx"))
const profileReports = strip(read("../profile/ProfileReportsSection.tsx"))
const profileBody = strip(read("../ProfileBody.tsx"))
const searchResults = strip(read("../search/SearchResults.tsx"))

describe("Your reports", () => {
  it("groups the list into open and closed under small headers, as flat ruled rows", () => {
    expect(reportsBody).toContain(
      "const entries = useMemo(() => groupReportsByState(reports), [reports])",
    )
    expect(reportsBody).toContain("data={signedOut ? [] : entries}")
    expect(reportsBody).toContain("t(`groups.${item.group}`, { count: item.count })")
    expect(reportsBody).toContain('frame="row"')
  })

  it("names an untitled report by its kind and searches the kind the row shows", () => {
    expect(reportsBody).toContain(
      "report.title?.trim() || t(reportKindLabelKey(report.category, report.type))",
    )
    expect(reportsBody).toMatch(
      /\[t\(`enums:category\.\$\{r\.category\}`\), t\(reportKindLabelKey\(r\.category, r\.type\)\)\]/,
    )
    expect(reportsBody).not.toContain("latestNote")
  })

  it("lets a failed list outrank a filter miss, and gives every state its way out", () => {
    expect(reportsBody).toMatch(
      /listLoading \|\| searchLoading \? "loading" : query\.isError \? "error" : q \? "noMatch" : "empty"/,
    )
    expect(reportsBody).toContain("onRetry={() => void query.refetch()}")
    expect(reportsBody).toMatch(/label: t\("search\.clear"\),\s*onPress: \(\) => setSearch\(""\)/)
    expect(reportsBody).toContain('cta: { label: t("empty.none.cta"), onPress: openReportFlow }')
  })
})

describe("the profile's Reports tab", () => {
  it("lists the reports as the shared report cards, the last one without a trailing gap", () => {
    expect(profileReports).toContain("<ReportRowView")
    expect(profileReports).not.toContain("frame=")
    expect(profileReports).toContain("divider={!last}")
    expect(profileReports).not.toContain("StatusBadge")
  })

  it("offers See all only when the profile counts more reports than it shows", () => {
    expect(profileReports).toContain("const seeAll = totalCount > reports.items.length")
    expect(profileReports).toContain(
      "{seeAll ? <SeeAllReports count={totalCount} onPress={reports.onSeeAll} /> : null}",
    )
  })

  it("loads with report skeletons, fails with Try again and empties with a line of why", () => {
    expect(profileReports).toContain('<SkeletonList rows={SKELETON_ROWS} kind="report" />')
    expect(profileReports).toMatch(
      /cta=\{\{ label: tCommon\("try_again"\), onPress: reports\.onRetry, variant: "outline" \}\}/,
    )
    expect(profileReports).toContain('body={t("reports.empty_body")}')
    expect(profileBody).toContain("onRetry: () => void refetchReports(),")
  })
})

describe("search results states", () => {
  it("reads a failed search and a partial one inline, each with Try again", () => {
    const phaseState = searchResults.slice(searchResults.indexOf("const phaseState ="))
    expect(phaseState).toMatch(/view\.phase === "error" \? \(\s*<EmptyState\s+variant="inline"/)
    expect(searchResults).toMatch(/title=\{t\("search\.partial_error_title"\)\}/)
    expect((searchResults.match(/cta=\{retryCta\}/g) ?? []).length).toBe(2)
  })
})
