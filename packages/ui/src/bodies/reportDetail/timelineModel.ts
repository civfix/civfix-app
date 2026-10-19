import type { ReportDTO, ReportStatus } from "@civfix/contract"
import type { TFunction } from "i18next"
import { type NodeKind, kindForStatus, citizenStatusLabel } from "../../primitives/reportTimelineLabels"
import { timelineEntryRender } from "../../primitives/reportTimelineModel"

const OPEN_FOR_FORWARDING: ReadonlySet<ReportStatus> = new Set(["submitted", "held", "published"])

export interface TimelineNode {
  kind: NodeKind
  when: string
  text: string
  detail?: string
  body?: string
}

export function buildTimeline(
  report: ReportDTO,
  t: TFunction,
  rel: (iso: string) => string,
): TimelineNode[] {
  const nodes: TimelineNode[] = []
  nodes.push({
    kind: "submitted",
    when: rel(report.createdAt),
    text: report.mine ? t("timeline.reported_by_you") : t("timeline.reported_by_neighbor"),
  })

  if (report.gov) {
    nodes.push({
      kind: "forwarded",
      when: rel(report.publishedAt ?? report.createdAt),
      text: t("timeline.forwarded_to_city"),
    })
  } else {
    nodes.push({
      kind: "pending",
      when: rel(report.createdAt),
      text: t("timeline.pending_submission"),
      // Why it is waiting only matters while it still waits; a closed report keeps the bare fact.
      ...(OPEN_FOR_FORWARDING.has(report.status) ? { detail: t("timeline.pending_note") } : {}),
    })
  }

  let prevStatus: ReportStatus | null = null
  report.timeline.forEach((entry, i) => {
    const render = timelineEntryRender(entry, i, prevStatus)
    prevStatus = entry.status
    if (render === "skip") return
    if (render === "hidden") {
      nodes.push({ kind: "hidden", when: rel(entry.at), text: t("timeline.hidden_from_map") })
      return
    }
    if (render === "unhidden") {
      nodes.push({ kind: "unhidden", when: rel(entry.at), text: t("timeline.shown_on_map_again") })
      return
    }
    if (render === "reopened") {
      nodes.push({
        kind: "reopened",
        when: rel(entry.at),
        text: t("timeline.reopened"),
        detail: entry.note ?? undefined,
      })
      return
    }
    if (render === "reply") {
      nodes.push({
        kind: "forwarded",
        when: rel(entry.at),
        text: t("timeline.reply_from_city"),
        detail: entry.note ?? undefined,
        ...(entry.body !== undefined ? { body: entry.body } : {}),
      })
      return
    }
    if (render === "note") {
      nodes.push({
        kind: "note",
        when: rel(entry.at),
        text: t("timeline.update"),
        detail: entry.note ?? undefined,
      })
      return
    }
    // A status change's note is the server's own "Status set to X", which repeats the line above it.
    const note = entry.kind === "status" ? undefined : (entry.note ?? undefined)
    nodes.push({
      kind: kindForStatus(entry.status),
      when: rel(entry.at),
      text: citizenStatusLabel(t, entry.status),
      detail: note,
    })
  })

  const linked = [...report.linkedEvents].sort(
    (a, b) => new Date(a.linkedAt).getTime() - new Date(b.linkedAt).getTime(),
  )
  for (const ev of linked) {
    nodes.push({
      kind: "linked",
      when: rel(ev.linkedAt),
      text: t("timeline.linked_to_cleanup", { title: ev.title }),
      detail: t("timeline.linked_to_cleanup_detail", { organizer: ev.organizer.name }),
    })
  }

  return nodes
}
