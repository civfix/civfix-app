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
  it("draws the grouped or plain entries the model picks, as flat ruled rows", () => {
    expect(reportsBody).toContain(
      "() => myReportsEntries({ reports: shown.reports, load: shown.load, query: q, kindLabel }),",
    )
    expect(reportsBody).toContain("myReportsShown({ load: shape, reports: all, lastComplete })")
    expect(reportsBody).toContain("data={signedOut ? [] : entries}")
    expect(reportsBody).toContain("t(`groups.${item.group}`, { count: item.count })")
    expect(reportsBody).toContain('frame="row"')
  })

  it("names an untitled report by its kind and searches the kind the row shows", () => {
    expect(reportsBody).toContain(
      "report.title?.trim() || t(reportKindLabelKey(report.category, report.type))",
    )
    expect(reportsBody).toContain("(r: ReportDTO) => t(reportKindLabelKey(r.category, r.type))")
    expect(reportsBody).not.toContain("enums:category")
  })

  it("shows the list's loading state until every page it will group is in", () => {
    expect(reportsBody).toContain(
      'const listLoading = isPending || query.isLoading || shown.load === "loading"',
    )
  })

  it("draws each row without a timeline note", () => {
    expect(reportsBody).not.toContain("latestNote")
  })

  it("lets a failed list outrank a filter miss, and gives every state its way out", () => {
    expect(reportsBody).toMatch(
      /listLoading \? "loading" : query\.isError \? "error" : q \? "noMatch" : "empty"/,
    )
    expect(reportsBody).toContain("onRetry={() => void query.refetch()}")
    expect(reportsBody).toMatch(/label: t\("search\.clear"\),\s*onPress: \(\) => setSearch\(""\)/)
    expect(reportsBody).toContain('cta: { label: t("empty.none.cta"), onPress: openReportFlow }')
  })
})

describe("the profile's Reports tab", () => {
  it("lists each report as its own shared report card, not rows inside one container", () => {
    expect(profileReports).toContain("<ReportRowView")
    expect(profileReports).not.toContain("frame=")
    expect(profileReports).not.toContain("reportList")
    expect(profileReports).not.toContain("StatusBadge")
  })

  it("always offers See all with the profile's report count, as main does", () => {
    expect(profileReports).toContain('{t("reports.see_all", { count: totalCount })}')
    expect(profileReports).not.toContain("seeAll ?")
  })

  it("keeps main's loading, error and empty lines", () => {
    expect(profileReports).toContain(
      '<Text style={sectionStyles.empty}>{t("reports.loading")}</Text>',
    )
    expect(profileReports).toContain(
      '<Text style={sectionStyles.empty}>{t("reports.error")}</Text>',
    )
    expect(profileReports).toContain(
      '<Text style={sectionStyles.empty}>{t("reports.empty")}</Text>',
    )
    expect(profileBody).not.toContain("onRetry")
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
