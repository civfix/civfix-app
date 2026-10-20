import { avatarColor, type MessageThreadDTO, type PersonDTO } from "@civfix/contract"
import { threadRoomId } from "../data/threadRoom"

export type ThreadAvatarPeer = Pick<PersonDTO, "id" | "name" | "avatarUrl" | "avatar">

export type ThreadAvatarInput = Pick<MessageThreadDTO, "id" | "kind" | "title" | "refId"> & {
  peer?: ThreadAvatarPeer | null
  channel?: boolean
}

export type ThreadMarkGlyph = "Users" | "Megaphone" | "Calendar" | "MapPin"

export interface ResolvedThreadAvatar {
  isGroup: boolean
  photoUrl: string | null
  name: string
  seed: string
  gradient: readonly [string, string] | null
  color: string
  /** The room-kind glyph a room's mark draws. */
  glyph: ThreadMarkGlyph
}

export function threadMarkGlyph(kind: MessageThreadDTO["kind"], channel = false): ThreadMarkGlyph {
  if (kind === "cleanup") return "Calendar"
  if (kind === "report") return "MapPin"
  return channel ? "Megaphone" : "Users"
}

export function resolveThreadAvatar(thread: ThreadAvatarInput): ResolvedThreadAvatar {
  const isGroup = thread.kind === "group" || thread.kind === "cleanup" || thread.kind === "report"
  // A group never shows a peer photo; ignore any peer attached to a non-DM thread.
  const peer = isGroup ? null : thread.peer ?? null
  const seed = peer?.id ?? threadRoomId(thread)
  const gradient = peer?.avatar ?? null
  const color = gradient?.[0] ?? avatarColor(seed)
  return {
    isGroup,
    photoUrl: peer?.avatarUrl ?? null,
    name: peer?.name ?? thread.title,
    seed,
    gradient,
    color,
    glyph: threadMarkGlyph(thread.kind, thread.channel === true),
  }
}
