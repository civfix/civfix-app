/**
 * Surfaces a refactor campaign changed by accident and that were put back as they shipped: the static
 * People and service-hours loading rows, the cluster list's raw address line, and the chat transcript's
 * empty state standing upright in its inverted list.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

describe("People list loading rows", () => {
  const social = read("../SocialBody.tsx")

  it("draws three still person-row skeletons rather than the pulsing announced skeleton", () => {
    expect(social).not.toContain("<LoadingState")
    expect(social.match(/<PersonRowSkeleton \/>/g)).toHaveLength(3)
    expect(social.match(/<PeopleSkeleton \/>/g)).toHaveLength(2)
    const row = read("../../primitives/PersonRow.tsx")
    const skeleton = row.slice(row.indexOf("export function PersonRowSkeleton("))
    expect(skeleton).not.toMatch(/SkeletonBlock|Animated/)
  })
})

describe("service-hours ledger loading rows", () => {
  const hours = read("../profile/ServiceHoursSection.tsx")

  it("keeps the ledger skeleton still", () => {
    expect(hours).not.toContain("SkeletonGroup")
    expect(hours).not.toContain("SkeletonBlock")
    expect(hours).not.toContain("SkeletonList")
    expect(hours).toContain("<View style={styles.skeletonMark} />")
  })
})

describe("cluster report rows", () => {
  const cluster = read("../ClusterReportsBody.tsx")

  it("names an untitled report by its kind and keeps only the street on the place line", () => {
    expect(cluster).toContain("t(reportKindLabelKey(category, type))")
    expect(cluster).toContain("subtitle={streetOf(report?.addr ?? pin.addr)}")
    expect(cluster).toContain("when={report ? timeAgo(report.createdAt) : null}")
    expect(cluster).not.toContain("enums:category.")
  })

  it("draws every row as the one report row, whose info line and mark are shared", () => {
    expect(cluster).toContain("<ReportRowView")
    expect(read("../ReportRow.tsx")).toContain("<ReportMetaLine")
    expect(read("../ReportRow.tsx")).toContain('import { ReportMark } from "../map/ReportMark"')
  })
})

describe("chat transcript empty state", () => {
  const conversation = read("../ConversationBody.tsx")

  it("hands the inverted list's flip-back style and layout handler to the one empty view", () => {
    expect(conversation.match(/<View style=\{\[styles\.center, style\]\} onLayout=\{onLayout\}>/g)).toHaveLength(1)
    expect(conversation).toContain("ListEmptyComponent={<TranscriptEmpty pinnedOnly={pinnedOnly} roomKind={roomKind} />}")
  })
})
