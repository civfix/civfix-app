import type { ReportDTO, ReportStatus } from "@civfix/contract"
import type { TFunction } from "i18next"
import { type NodeKind, kindForStatus, citizenStatusLabel } from "../../primitives/reportTimelineLabels"
import { timelineEntryRender } from "../../primitives/reportTimelineModel"

const WAITING_FOR_CITY: ReadonlySet<ReportStatus> = new Set(["submitted", "published"])

// The server writes these for every operator status change (admin-report-status.ts `statusChangeNote`); they
// only restate the status line they sit under.
function isAutoStatusNote(note: string | null | undefined): boolean {
  return !!note && (/^Status set to /.test(note) || note === "Report removed")
}

export interface TimelineNode {
  kind: NodeKind
  /** The report status the entry records, which decides its dot colour; absent for non-status entries. */
  status?: ReportStatus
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
  } else if (report.status === "held") {
    nodes.push({
      kind: "pending",
      status: "held",
      when: rel(report.createdAt),
      text: citizenStatusLabel(t, "held"),
      detail: t("timeline.held_note"),
    })
  } else {
    // The wait is explained only while it lasts; once someone acted, the entry is the past fact.
    const waiting = WAITING_FOR_CITY.has(report.status)
    nodes.push({
      kind: "pending",
      status: "published",
      when: rel(report.createdAt),
      text: waiting ? citizenStatusLabel(t, "published") : t("timeline.pending_past"),
      ...(waiting ? { detail: t("timeline.pending_note") } : {}),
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
    const note = isAutoStatusNote(entry.note) ? undefined : (entry.note ?? undefined)
    nodes.push({
      kind: kindForStatus(entry.status),
      status: entry.status,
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
