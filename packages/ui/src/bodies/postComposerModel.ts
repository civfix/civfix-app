import type { TFunction } from "i18next"
import type {
  CleanupDTO,
  LinkedEventRef,
  LinkedReportRef,
  PostDTO,
  PostRefDTO,
  ReportDTO,
  UserMentionDTO,
} from "@civfix/contract"
import type { MentionCandidate } from "../primitives/MentionAutocomplete"
import { splitPostBodyMentions } from "./postCardModel"
import type { PostComposerMedia, PostComposerMode } from "./postComposerStore"

export type PostComposerAttachmentPanel = "events" | "reports" | null

export interface PostComposerModel {
  title: string
  submitLabel: string
  placeholder: string
}

export function buildPostComposerModel(mode: PostComposerMode, t: TFunction): PostComposerModel {
  if (mode === "reply") {
    return {
      title: t("mode.reply.title"),
      submitLabel: t("action.reply"),
      placeholder: t("mode.reply.placeholder"),
    }
  }
  if (mode === "quote") {
    return {
      title: t("mode.quote.title"),
      submitLabel: t("action.post"),
      placeholder: t("mode.quote.placeholder"),
    }
  }
  return {
    title: t("mode.post.title"),
    submitLabel: t("action.post"),
    placeholder: t("mode.post.placeholder"),
  }
}

export function activePostMentions(
  body: string,
  mentions: readonly UserMentionDTO[],
): UserMentionDTO[] {
  if (mentions.length === 0) return []
  const present = new Set(
    splitPostBodyMentions(body, mentions).flatMap((segment) =>
      segment.kind === "mention" ? [segment.userId] : [],
    ),
  )
  return mentions.filter((mention) => present.has(mention.id))
}

/**
 * The draft's mention list after picking `candidate`, or null when there is nothing to record: a
 * jurisdiction handle stays plain body text. A re-picked user moves to the end with its fresh names.
 */
export function mergeMention(
  mentioned: readonly UserMentionDTO[],
  candidate: MentionCandidate,
): UserMentionDTO[] | null {
  if (candidate.kind === "jurisdiction") return null
  const user: UserMentionDTO = { id: candidate.id, handle: candidate.handle, displayName: candidate.displayName }
  return [...mentioned.filter((item) => item.id !== user.id), user]
}

export function togglePostComposerAttachmentPanel(
  current: PostComposerAttachmentPanel,
  requested: Exclude<PostComposerAttachmentPanel, null>,
): PostComposerAttachmentPanel {
  return current === requested ? null : requested
}

// A failed or unfinished upload has no media row to point at, so it never goes into the post.
export function readyMediaUploadIds(media: readonly PostComposerMedia[]): string[] {
  return media.flatMap((item) => (item.status === "ready" && item.uploadId ? [item.uploadId] : []))
}

export type PostComposerAttachVariant = "pills" | "hidden"

export type PostComposerAttachGroupState = "attached" | "list" | "empty" | "loading"

export interface PostComposerAttachGroupPlan {
  state: PostComposerAttachGroupState
  visibleCount: number
  showMoreVisible: boolean
}

export interface PostComposerAttachPlan {
  variant: PostComposerAttachVariant
  events: PostComposerAttachGroupPlan
  reports: PostComposerAttachGroupPlan
  eventPanelVisible: boolean
  reportPanelVisible: boolean
}

interface AttachGroupInput {
  loaded: boolean
  count: number
  hasNextPage?: boolean
}

function buildGroupPlan(input: AttachGroupInput): PostComposerAttachGroupPlan {
  const none = { visibleCount: 0, showMoreVisible: false }
  if (!input.loaded) return { state: "loading", ...none }
  if (input.count === 0) return { state: "empty", ...none }
  return {
    state: "list",
    visibleCount: input.count,
    showMoreVisible: input.hasNextPage === true,
  }
}

export function buildPostComposerAttachPlan(args: {
  mode: PostComposerMode
  signedIn: boolean
  attachmentPanel: PostComposerAttachmentPanel
  events: Omit<AttachGroupInput, "hasNextPage">
  reports: AttachGroupInput
}): PostComposerAttachPlan {
  if (!args.signedIn) {
    const hidden: PostComposerAttachGroupPlan = {
      state: "empty",
      visibleCount: 0,
      showMoreVisible: false,
    }
    return { variant: "hidden", events: hidden, reports: hidden, eventPanelVisible: false, reportPanelVisible: false }
  }
  // Linking is one tap behind a labelled toolbar button in every mode: the lists of the author's events
  // and reports open only when asked for, instead of filling the composer under the field.
  return {
    variant: "pills",
    events: buildGroupPlan(args.events),
    reports: buildGroupPlan(args.reports),
    eventPanelVisible: args.attachmentPanel === "events",
    reportPanelVisible: args.attachmentPanel === "reports",
  }
}

export function shouldClearStaleAttachedEvent(args: {
  attachedEventId: string | null
  resolved: boolean
  loaded: boolean
}): boolean {
  return args.attachedEventId != null && !args.resolved && args.loaded
}

export function shouldClearStaleAttachedReport(args: {
  attachedReportId: string | null
  resolved: boolean
  loaded: boolean
  hasNextPage: boolean
  hasSnapshot?: boolean
}): boolean {
  if (args.hasSnapshot) return false
  return args.attachedReportId != null && !args.resolved && args.loaded && !args.hasNextPage
}

export function buildComposerQuoteRef(post: PostDTO): PostRefDTO {
  return {
    id: post.id,
    author: post.author,
    organization: post.organization ?? null,
    kind: post.kind,
    excerpt: post.body ?? "",
    createdAt: post.createdAt,
    media: post.media ?? [],
    body: post.body ?? null,
    event: post.event ?? null,
    report: post.report ?? null,
  }
}

export function buildComposerEventRef(event: CleanupDTO, linkedAt = event.scheduledAt): LinkedEventRef {
  return {
    id: event.id,
    title: event.title,
    eventKind: event.eventKind,
    status: event.status,
    scheduledAt: event.scheduledAt,
    endsAt: event.endsAt ?? null,
    timezone: event.timezone ?? null,
    lat: event.lat,
    lng: event.lng,
    going: event.going,
    organizer: event.organizer,
    linkedAt,
  }
}

export function resolveComposerEvent(
  attachedEventId: string | null,
  attachedEvent: LinkedEventRef | null,
  availableEvents: readonly CleanupDTO[],
): LinkedEventRef | null {
  if (!attachedEventId) return null
  if (attachedEvent?.id === attachedEventId) return attachedEvent

  const availableEvent = availableEvents.find((event) => event.id === attachedEventId)
  return availableEvent ? buildComposerEventRef(availableEvent) : null
}

function buildComposerReportRef(
  report: Pick<ReportDTO, "id" | "category" | "type" | "status" | "lat" | "lng" | "addr" | "title" | "description" | "media">,
  linkedAt = new Date().toISOString(),
): LinkedReportRef {
  return {
    id: report.id,
    category: report.category,
    type: report.type,
    title: report.title ?? report.description ?? "Report",
    status: report.status,
    lat: report.lat,
    lng: report.lng,
    addr: report.addr,
    thumbUrl: report.media?.[0]?.thumbUrl ?? report.media?.[0]?.url ?? null,
    linkedAt,
  }
}

export function resolveComposerReport(
  attachedReportId: string | null,
  attachedReport: LinkedReportRef | null,
  availableReports: readonly ReportDTO[],
): LinkedReportRef | null {
  if (!attachedReportId) return null
  if (attachedReport?.id === attachedReportId) return attachedReport

  const available = availableReports.find((report) => report.id === attachedReportId)
  return available ? buildComposerReportRef(available) : null
}
