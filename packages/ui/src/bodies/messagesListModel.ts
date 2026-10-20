export function matchesThreadQuery(
  thread: { title: string; last?: string | null },
  query: string,
): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    thread.title.toLowerCase().includes(q) || (thread.last ?? "").toLowerCase().includes(q)
  )
}

export const UNREAD_BADGE_CAP = 99

export function unreadBadgeLabel(unread: number): string | number {
  return unread > UNREAD_BADGE_CAP ? `${UNREAD_BADGE_CAP}+` : unread
}

export type ThreadRowActionKey = "mute" | "markRead" | "hide"

export interface ThreadRowActionModel {
  key: ThreadRowActionKey
  label: string
  a11yLabel: string
  icon: "Bell" | "BellOff" | "CheckCheck" | "EyeOff"
  tone: "mute" | "read" | "hide"
  destructive: boolean
}

export interface ThreadRowActionLabels {
  mute: string
  markRead: string
  hide: string
  hideA11y: string
}

/** One ordered action list, so every surface that offers them agrees on which exist and in what order. */
export function threadRowActions({
  unread,
  muted,
  labels,
}: {
  unread: boolean
  muted: boolean
  labels: ThreadRowActionLabels
}): ThreadRowActionModel[] {
  const actions: ThreadRowActionModel[] = [
    {
      key: "mute",
      label: labels.mute,
      a11yLabel: labels.mute,
      icon: muted ? "Bell" : "BellOff",
      tone: "mute",
      destructive: false,
    },
  ]
  if (unread) {
    actions.push({
      key: "markRead",
      label: labels.markRead,
      a11yLabel: labels.markRead,
      icon: "CheckCheck",
      tone: "read",
      destructive: false,
    })
  }
  actions.push({
    key: "hide",
    label: labels.hide,
    a11yLabel: labels.hideA11y,
    icon: "EyeOff",
    tone: "hide",
    // Hiding deletes nothing: the conversation comes back when someone writes, so it is not a danger action.
    destructive: false,
  })
  return actions
}
