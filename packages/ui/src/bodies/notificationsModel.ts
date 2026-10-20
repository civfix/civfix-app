import type { NotificationDTO, NotificationType } from "@civfix/contract"
import type { IconName } from "../typography"

/**
 * One glyph per kind of event, drawn bare in the row's leading slot. Kinds that mean the same thing to a
 * reader share a glyph (every chat is a speech bubble); none gets a colour, because a tint here would
 * encode nothing the glyph does not already say.
 */
export function notificationGlyph(type: NotificationType): IconName {
  switch (type) {
    case "post_like":
      return "Heart"
    case "post_repost":
    case "post_quote":
      return "Repeat2"
    case "post_reply":
      return "CornerUpLeft"
    case "post_mention":
      return "AtSign"
    case "new_follower":
      return "UserPlus"
    case "report_update":
      return "MapPin"
    case "report_chat":
    case "cleanup_chat":
    case "group_chat":
    case "dm":
      return "MessageCircle"
    case "cleanup_reminder":
    case "cleanup_cancelled":
      return "Calendar"
    case "cleanup_role":
    case "cleanup_slot":
    case "event_team_invite":
      return "ClipboardList"
    case "event_broadcast":
      return "Megaphone"
    case "hours_logged":
      return "Clock"
    case "org_invite":
      return "Building2"
    case "claim_available":
      return "ShieldCheck"
    case "system":
    default:
      return "Bell"
  }
}

/**
 * Kinds whose server title is a generic label ("New like", "New follower") or repeats the body ("Rosa
 * mentioned you" over "Rosa mentioned you in a post"). For these the body is the whole story: it names
 * who did what, so it becomes the row's one line and the title is dropped (S57).
 */
const BODY_IS_THE_SENTENCE: ReadonlySet<NotificationType> = new Set<NotificationType>([
  "post_like",
  "post_repost",
  "post_reply",
  "post_quote",
  "post_mention",
  "new_follower",
])

export interface NotificationLines {
  headline: string
  detail: string | null
}

export function notificationLines(item: Pick<NotificationDTO, "type" | "title" | "body">): NotificationLines {
  const body = item.body?.trim() || null
  if (body && BODY_IS_THE_SENTENCE.has(item.type)) return { headline: body, detail: null }
  return { headline: item.title, detail: body }
}

export type NotificationSection = "new" | "earlier"

export type NotificationListItem =
  | { kind: "header"; key: string; section: NotificationSection; first: boolean }
  | { kind: "row"; key: string; notification: NotificationDTO; last: boolean }

/**
 * Unread notifications first under "New", then the rest under "Earlier", each newest first. Splitting
 * by state rather than by day answers the question the screen is opened for (what haven't I seen?) and
 * lets the section carry unread instead of a dot on every row.
 */
export function notificationListItems(items: readonly NotificationDTO[]): NotificationListItem[] {
  const byNewest = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const fresh = byNewest.filter((n) => !n.read)
  const seen = byNewest.filter((n) => n.read)
  const out: NotificationListItem[] = []
  const push = (section: NotificationSection, list: NotificationDTO[]) => {
    if (list.length === 0) return
    out.push({ kind: "header", key: `header:${section}`, section, first: out.length === 0 })
    list.forEach((notification, index) =>
      out.push({ kind: "row", key: notification.id, notification, last: index === list.length - 1 }),
    )
  }
  push("new", fresh)
  push("earlier", seen)
  return out
}
