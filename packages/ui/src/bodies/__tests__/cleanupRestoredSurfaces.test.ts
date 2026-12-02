/**
 * Surfaces a refactor campaign changed by accident and that were put back as they shipped: the static
 * People and service-hours loading rows, the cluster list's place line, and the chat transcript's
 * empty state standing upright in its inverted list.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

describe("People list loading rows", () => {
  const social = read("../SocialBody.tsx")

  it("draws three still rows with separators rather than the pulsing announced skeleton", () => {
    expect(social).not.toContain("<LoadingState")
    expect(social.match(/<RowSkeleton \/>/g)).toHaveLength(3)
    expect(social.match(/<PeopleSkeleton \/>/g)).toHaveLength(2)
    expect(social).toMatch(/function RowSkeleton\(\) \{[\s\S]*?<View style=\{styles\.row\}>/)
  })
})

describe("service-hours ledger loading rows", () => {
  const hours = read("../profile/ServiceHoursSection.tsx")

  it("keeps the ledger skeleton still", () => {
    expect(hours).not.toContain("SkeletonGroup")
    expect(hours).not.toContain("SkeletonBlock")
    expect(hours).toContain("<View style={styles.skeletonChip} />")
  })
})

describe("cluster report rows", () => {
  const cluster = read("../ClusterReportsBody.tsx")
  const reportRow = read("../ReportRow.tsx")

  it("names an untitled report by its kind and keeps only the street on the place line", () => {
    expect(cluster).toContain("t(reportKindLabelKey(category, type))")
    expect(cluster).toContain(
      "subtitle={streetOf(report?.addr ?? pin.addr) ?? (isLoading ? LOADING_PLACE : null)}",
    )
    expect(cluster).toMatch(/const street = addr\?\.split\(","\)\[0\]\?\.trim\(\)/)
    expect(cluster).toContain("when={report ? timeAgo(report.createdAt) : null}")
    expect(cluster).not.toContain("enums:category.")
    expect(cluster).not.toContain("pin.description")
  })

  it("holds the place line's room while the report loads, so the row keeps its height", () => {
    expect(cluster).toContain('const LOADING_PLACE = " "')
    expect(cluster).toContain("const { data: report, isLoading } = useReport(pin.id)")
  })

  it("draws every row as the one report card, whose info line and mark are shared", () => {
    expect(cluster).toContain("<ReportRowView")
    expect(cluster).not.toMatch(/frame="row"/)
    expect(cluster).toContain("divider={!last}")
    expect(reportRow).toContain("<ReportMetaLine")
    expect(reportRow).toContain('import { ReportMark } from "../map/ReportMark"')
  })

  it("heads the reports linked to an event with their count, under the event's own row", () => {
    expect(cluster).toContain('t("linked_heading", { count: reports.length })')
    expect(cluster).toMatch(/<ClusterEventRow event=\{event\} \/>\s*<Text/)
  })
})

describe("chat transcript empty state", () => {
  const conversation = read("../ConversationBody.tsx")

  it("hands the inverted list's flip-back style and layout handler to the one empty view", () => {
    expect(
      conversation.match(/<View style=\{\[styles\.center, style\]\} onLayout=\{onLayout\}>/g),
    ).toHaveLength(1)
    expect(conversation).toContain(
      "ListEmptyComponent={<TranscriptEmpty pinnedOnly={pinnedOnly} roomKind={roomKind} />}",
    )
  })

  it("draws the shared EmptyState with copy that says who the room's messages reach", () => {
    const empty = conversation.slice(
      conversation.indexOf("function TranscriptEmpty("),
      conversation.indexOf("function EventContext("),
    )
    expect(empty).toMatch(/<EmptyState\s+variant="detail"/)
    for (const key of [
      "pins.empty_body",
      "list.empty_body_dm",
      "list.empty_body_event",
      "list.empty_body_report",
      "list.empty_body_group",
    ]) {
      expect(empty).toContain(`t("${key}")`)
    }
  })

  it("uses the shared loading state and offers Try again when the history fails", () => {
    expect(conversation).toContain('<LoadingState variant="detail" />')
    expect(conversation).toMatch(
      /cta=\{\{ label: t\("list\.retry"\), onPress: chat\.reload, variant: "outline" \}\}/,
    )
  })
})
