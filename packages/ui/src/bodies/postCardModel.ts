import type { TFunction } from "i18next"
import type {
  LinkedEventRef,
  LinkedReportRef,
  OrganizationRefDTO,
  PersonDTO,
  PostDTO,
  PostRefDTO,
  UserMentionDTO,
} from "@civfix/contract"
import { escapeRegExp, normalizeHandle } from "./mentionText"
import { listTimeAgo } from "./relativeTime"

export type PostCardVariant = "post" | "event" | "repost" | "quote" | "reply" | "fix-confirmed"
export type PostFixLayout = "before-after" | "cleared" | null

export interface PostCardModelOptions {
  timeAgo?: (iso: string) => string
}

export interface PostIdentity {
  organization: OrganizationRefDTO | null
  affiliation: OrganizationRefDTO | null
  official: boolean
  name: string
  personName: string
  handleLabel: string | null
  viaLabel: string | null
  personId: string | null
  avatarName: string
  avatarSeed: string
  avatarUrl: string | null
  avatarGradient: PersonDTO["avatar"]
}

export function buildPostIdentity(
  author: PersonDTO | null | undefined,
  organization: OrganizationRefDTO | null | undefined,
  t: TFunction,
  fallbackName: string,
): PostIdentity {
  const org = organization ?? null
  const handle = (author?.handle ? normalizeHandle(author.handle).trim() : "") || null
  const personName = author?.name ?? fallbackName
  return {
    organization: org,
    affiliation: org ? null : (author?.organization ?? null),
    official: !org && author?.official === true,
    name: org ? org.name : personName,
    personName,
    handleLabel: org || !handle ? null : `@${handle}`,
    viaLabel: org ? t("post_card.via", { author: handle ? `@${handle}` : personName }) : null,
    personId: author?.id ?? null,
    avatarName: org ? org.name : personName,
    avatarSeed: org ? org.id : (author?.id ?? fallbackName),
    avatarUrl: org ? (org.logoUrl ?? null) : (author?.avatarUrl ?? null),
    avatarGradient: org ? null : (author?.avatar ?? null),
  }
}

export function identityA11yLabel(identity: PostIdentity, t: TFunction): string {
  return identity.organization
    ? t("post_card.org_a11y", { name: identity.name })
    : t("post_card.profile_a11y", { name: identity.name })
}

export interface PostCardModel {
  variant: PostCardVariant
  identity: PostIdentity
  repostAttribution: string | null
  embeddedPost: PostRefDTO | null
  fixLayout: PostFixLayout
  categoryLabel: string | null
  resolutionLabel: string | null
  handleLabel: string | null
  timeLabel: string
  bodyExpandable: boolean
  showFixShowcase: boolean
  replyingToLabel: string | null
}

export const POST_BODY_CLAMP_LINES = 10

const BODY_CLAMP_CHARS = 340

export type PostBodySegment =
  | { kind: "text"; text: string }
  | { kind: "mention"; text: string; userId: string; handle: string }

export function splitPostBodyMentions(
  body: string,
  mentions: readonly UserMentionDTO[] | undefined,
): PostBodySegment[] {
  if (!body) return []
  const byHandle = new Map<string, UserMentionDTO>()
  for (const mention of mentions ?? []) {
    const handle = normalizeHandle(mention.handle).trim()
    if (handle) byHandle.set(handle.toLocaleLowerCase(), mention)
  }
  if (byHandle.size === 0) return [{ kind: "text", text: body }]
  const alternatives = [...byHandle.values()]
    .map((mention) => normalizeHandle(mention.handle).trim()).filter(Boolean)
    .sort((a, b) => b.length - a.length).map(escapeRegExp)
  // Same left boundary as chat's mentionMatch: `bob@maria.com` must not tint (or send) a mention.
  const pattern = new RegExp(`(^|[^\\w@])@(${alternatives.join("|")})(?![\\w])`, "gi")
  const segments: PostBodySegment[] = []
  let cursor = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(body)) !== null) {
    const start = match.index + (match[1] ?? "").length
    if (start > cursor) segments.push({ kind: "text", text: body.slice(cursor, start) })
    const matchedHandle = match[2] ?? ""
    const token = body.slice(start, pattern.lastIndex)
    const mention = byHandle.get(matchedHandle.toLocaleLowerCase())
    segments.push(mention
      ? { kind: "mention", text: token, userId: mention.id, handle: normalizeHandle(mention.handle) }
      : { kind: "text", text: token })
    cursor = pattern.lastIndex
  }
  if (cursor < body.length) segments.push({ kind: "text", text: body.slice(cursor) })
  return segments.length > 0 ? segments : [{ kind: "text", text: body }]
}

export function repostBodyText(embedded: PostRefDTO): string {
  if (embedded.deleted) return ""
  const body = embedded.body
  if (typeof body === "string") return body
  return embedded.excerpt
}

export interface PostMenuRepost {
  id: string
  authorId: string
}

export interface PostMenuSubject {
  id: string
  authorId: string | null
  repost: PostMenuRepost | null
  /** Save acts on the row's own post, the id the server resolves to the original for a repost. */
  save: { id: string; saved: boolean }
}

export function postMenuSubject(post: PostDTO): PostMenuSubject {
  const original = post.kind === "repost" ? post.repostOf : null
  if (original && !original.deleted) {
    return {
      id: original.id,
      authorId: original.author?.id ?? null,
      repost: { id: post.id, authorId: post.author.id },
      save: { id: post.id, saved: post.viewer.saved },
    }
  }
  return { id: post.id, authorId: post.author.id, repost: null, save: { id: post.id, saved: post.viewer.saved } }
}

export function repostSubjectAuthorId(post: PostDTO): string {
  if (post.kind === "repost" && post.repostOf?.author) return post.repostOf.author.id
  return post.author.id
}

export function buildPostCardModel(
  post: PostDTO,
  t: TFunction,
  options: PostCardModelOptions = {},
): PostCardModel {
  const isFix = post.report?.status === "resolved" && (post.media?.length ?? 0) > 0
  const variant: PostCardVariant = isFix ? "fix-confirmed"
    : post.kind === "repost" ? "repost"
    : post.kind === "quote" ? "quote"
    : post.kind === "reply" ? "reply"
    : post.event ? "event" : "post"
  const timeLabel = (options.timeAgo ?? listTimeAgo)(post.createdAt)
  const identity = buildPostIdentity(
    post.author,
    post.organization,
    t,
    t("post_card.deleted_account"),
  )
  const embedded = post.repostOf ?? null
  const body =
    variant === "repost" && embedded ? repostBodyText(embedded) : post.body ?? ""
  const mediaCount = post.media?.length ?? 0
  const fixLayout: PostFixLayout = !isFix ? null : mediaCount >= 2 ? "before-after" : mediaCount === 1 ? "cleared" : null
  const categoryLabel = post.report
    ? post.report.type
      ? t(`enums:reportType.${post.report.type}`)
      : t(`enums:category.${post.report.category}`)
    : null
  return {
    variant,
    identity,
    repostAttribution: post.kind === "repost"
      ? t("post_card.repost_attribution", { name: post.author.name })
      : null,
    embeddedPost: post.repostOf ?? null,
    fixLayout,
    categoryLabel,
    resolutionLabel: isFix && post.event ? t("post_card.cleared_at", { title: post.event.title }) : null,
    handleLabel: identity.handleLabel,
    timeLabel,
    bodyExpandable: body.length > BODY_CLAMP_CHARS
      || (body.match(/\n/g)?.length ?? 0) >= POST_BODY_CLAMP_LINES,
    showFixShowcase: isFix && fixLayout !== null,
    replyingToLabel: replyingToLabel(post, t),
  }
}

const EMPTY_MEDIA: PostDTO["media"] = []

export interface PostCardView {
  isRepost: boolean
  embedded: PostRefDTO | null
  /** What the row tap opens: a repost opens the original it shows. */
  rowPostId: string
  /**
   * A repost's comment and quote belong to the original, like the row tap and the menu. A deleted original
   * cannot be opened, so those fall back to the wrapper (the server resolves its actions to the original).
   */
  actionTargetId: string
  /** The original a repost can still jump to; null for an ordinary post or a deleted original. */
  openableOriginalId: string | null
  media: PostDTO["media"]
  displayEvent: LinkedEventRef | null
  displayReport: LinkedReportRef | null
}

export function buildPostCardView(post: PostDTO, model: PostCardModel): PostCardView {
  const embedded = model.embeddedPost
  const isRepost = model.variant === "repost" && embedded != null
  const liveOriginal = isRepost && embedded && !embedded.deleted ? embedded : null
  return {
    isRepost,
    embedded,
    rowPostId: isRepost && embedded ? embedded.id : post.id,
    actionTargetId: liveOriginal ? liveOriginal.id : post.id,
    openableOriginalId: liveOriginal ? liveOriginal.id : null,
    media: isRepost && embedded ? embedded.media ?? EMPTY_MEDIA : post.media ?? EMPTY_MEDIA,
    displayEvent: isRepost ? (embedded?.event ?? null) : (post.event ?? null),
    displayReport: isRepost ? (embedded?.report ?? null) : (post.report ?? null),
  }
}

function replyingToLabel(post: PostDTO, t: TFunction): string | null {
  if (post.kind !== "reply") return null
  const parentAuthor = post.replyTo?.author
  if (!parentAuthor) return null
  const handle = parentAuthor.handle ? normalizeHandle(parentAuthor.handle).trim() : ""
  return handle
    ? t("post_card.replying_to", { handle: `@${handle}` })
    : t("post_card.replying_to", { handle: parentAuthor.name })
}

/** One label per grid cell: four identical "Post attachment" alts give a screen reader nothing to tell apart. */
export function postMediaA11yLabel(
  t: TFunction,
  kind: PostDTO["media"][number]["kind"],
  index: number,
  count: number,
): string {
  if (count <= 1) return t("post_card.media_a11y")
  const position = { index: index + 1, count }
  return kind === "video"
    ? t("post_card.media_video_position_a11y", position)
    : t("post_card.media_photo_position_a11y", position)
}
