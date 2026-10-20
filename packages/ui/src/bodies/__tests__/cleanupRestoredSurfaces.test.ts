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

  it("writes the one report info line (status, kind, age) and puts the street on its own line", () => {
    expect(cluster).toContain("const kindLabel = t(reportKindLabelKey(category, report?.type ?? pin.type))")
    expect(cluster).toContain("{` · ${kindLabel}`}")
    expect(cluster).toContain("{report ? ` · ${timeAgo(report.createdAt)}` : null}")
    expect(cluster).toContain("color={statusTone(status, th).fg}")
  })

  it("draws every row on the shared ListRow with the one report mark", () => {
    expect(cluster).toContain("<ListRow")
    expect(cluster).toContain("<ReportMark")
    expect(cluster).not.toContain("ReportRowView")
  })
})

describe("chat transcript empty state", () => {
  const conversation = read("../ConversationBody.tsx")

  it("hands the inverted list's flip-back style and layout handler to the one empty view", () => {
    expect(conversation.match(/<View style=\{\[styles\.center, style\]\} onLayout=\{onLayout\}>/g)).toHaveLength(1)
    expect(conversation).toContain("ListEmptyComponent={<TranscriptEmpty pinnedOnly={pinnedOnly} roomKind={roomKind} />}")
  })
})
