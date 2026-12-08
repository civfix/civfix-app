import { useMemo } from "react"
import {
  ErrorCode,
  WsErrorCode,
  appErrorCode,
  type ChatMessageDTO,
  type MessageThreadDTO,
  type PersonDTO,
  type RoomKind,
} from "@civfix/contract"
import type { ChatItem } from "../../helpers"
import type { TFunction } from "i18next"
import { useT } from "../../i18n"
import { useThreadForRoom } from "../../data/hooks/chat"
import type { ChatRoomError } from "../../data"
import { dayKey, dayLabel, type DayLabelOptions } from "../relativeTime"

export const FLASH_DURATION_MS = 900
export const BUBBLE_LONG_PRESS_MS = 300

export interface ConvoMeta {
  kind: MessageThreadDTO["kind"]
  title: string
  members: number
  roomId: string
  muted?: boolean
  channel?: boolean
  peerId?: string | undefined
  peerName?: string | undefined
  peerHandle?: string | null
  peerAvatarUrl?: string | null
  peerAvatar?: PersonDTO["avatar"]
}

export type RenderItem =
  | { type: "sep"; id: string; label: string }
  | {
      type: "row"
      id: string
      item: ChatItem
      showName: boolean
      groupStart: boolean
      groupEnd: boolean
      /** Built with the rows, so a memoized bubble's "Today" turns to "Yesterday" when the rows rebuild. */
      when: string
    }
  | { type: "typing"; id: string; name: string | null }

export function pinnedRenderRows(
  pins: readonly ChatMessageDTO[],
  viewerId: string | null,
  isGroup: boolean,
  dayLabels: DayLabelOptions = {},
  breakLabel?: BreakLabel,
): RenderItem[] {
  const stamp = makeStamper(dayLabels, breakLabel)
  return pins.map((m) => {
    const mine = viewerId !== null && m.from?.id === viewerId
    return {
      type: "row" as const,
      id: m.id,
      item: { message: m, mine, pending: false, failed: false },
      showName: isGroup && !mine && m.kind !== "system",
      groupStart: true,
      groupEnd: true,
      when: stamp(m.createdAt, dayKey(m.createdAt)),
    }
  })
}

export function typingNames(
  typingUserIds: string[],
  names: Map<string, string>,
  t: TFunction,
): string {
  if (typingUserIds.length > 2) return t("typing.names_several")
  const labels = typingUserIds.map((id) => names.get(id) ?? t("typing.someone"))
  return labels.length === 1
    ? t("typing.names_one", { name: labels[0] })
    : t("typing.names_two", { first: labels[0], second: labels[1] })
}

export function getScrollableNode(
  list: { getScrollableNode?: () => unknown } | null,
): { scrollTop: number; scrollHeight: number } | null {
  if (!list || typeof list.getScrollableNode !== "function") return null
  const node = list.getScrollableNode() as { scrollTop?: number; scrollHeight?: number } | null
  return node && typeof node.scrollTop === "number" && typeof node.scrollHeight === "number"
    ? (node as { scrollTop: number; scrollHeight: number })
    : null
}

const TRANSIENT_ERROR_COPY_KEYS: Record<string, string> = {
  [ErrorCode.RATE_LIMITED]: "room_error.rate_limited",
  [WsErrorCode.BLOCKED]: "room_error.blocked",
  [WsErrorCode.CHANNEL_READ_ONLY]: "room_error.read_only",
  [WsErrorCode.REPLY_WRONG_ROOM]: "room_error.reply_unavailable",
  [WsErrorCode.REPLY_DELETED_TARGET]: "room_error.reply_unavailable",
  [WsErrorCode.BAD_FRAME]: "room_error.send_rejected",
  [ErrorCode.VALIDATION]: "room_error.send_rejected",
}

export function transientErrorCopyKey(code: string): string {
  return TRANSIENT_ERROR_COPY_KEYS[code] ?? "room_error.transient"
}

/** The edit-save failure toast. Never the error's own message: AppError text is English-only. */
export function editErrorCopyKey(err: unknown): string {
  return appErrorCode(err) === ErrorCode.NOT_FOUND
    ? "composer.edit_unavailable"
    : "composer.save_error"
}

export function roomErrorCopy(
  error: ChatRoomError | null,
  meta: ConvoMeta,
  t: TFunction,
): string | null {
  if (!error) return null
  switch (error.code) {
    case "FORBIDDEN":
      return meta.kind === "dm"
        ? t("room_error.dm_not_accepting", { name: meta.title })
        : t("room_error.group_no_access")
    case "NOT_FOUND":
      return meta.kind === "dm"
        ? t("room_error.dm_unavailable", { name: meta.title })
        : t("room_error.group_unavailable")
    default:
      return error.message && error.message.length < 160 ? error.message : t("room_error.generic")
  }
}

/**
 * A pause this long inside one day starts a new time break in the transcript. Short enough that "running
 * 10 late" on the morning of an event carries its own time, long enough that a back-and-forth reads as one
 * run.
 */
export const TIME_BREAK_GAP_MS = 15 * 60_000

/**
 * Turns a day label and a message time into a break's label ("Yesterday, 8:34 PM"). With it, the
 * transcript carries time as breaks between runs, and bubbles carry no clock of their own.
 */
export type BreakLabel = (day: string, iso: string) => string

/** Rows rebuild on every live patch, so a build formats each day's label once, not once per message. */
function makeStamper(
  dayLabels: DayLabelOptions,
  breakLabel?: BreakLabel,
): (iso: string, day: string) => string {
  let labelledDay = ""
  let label = ""
  return (iso, day) => {
    if (day !== labelledDay) {
      label = dayLabel(iso, dayLabels)
      labelledDay = day
    }
    return breakLabel ? breakLabel(label, iso) : label
  }
}

export function buildRenderItems(
  items: ChatItem[],
  isGroup: boolean,
  dayLabels: DayLabelOptions = {},
  breakLabel?: BreakLabel,
): RenderItem[] {
  const stamp = makeStamper(dayLabels, breakLabel)
  const rows: RenderItem[] = []
  let lastDay = ""
  let lastAt = Number.NaN
  let lastAuthor: string | null = null
  for (const item of items) {
    const iso = item.message.createdAt
    const dk = dayKey(iso)
    const at = Date.parse(iso)
    let runBroken = false
    const when = stamp(iso, dk)
    if (dk && dk !== lastDay) {
      rows.push({ type: "sep", id: `sep-${dk}`, label: when })
      lastDay = dk
      runBroken = true
    } else if (
      breakLabel &&
      Number.isFinite(at) &&
      Number.isFinite(lastAt) &&
      at - lastAt >= TIME_BREAK_GAP_MS
    ) {
      rows.push({ type: "sep", id: `sep-${dk}-${at}`, label: when })
      runBroken = true
    }
    if (runBroken) lastAuthor = null
    if (Number.isFinite(at)) lastAt = at
    const author = item.message.from?.id ?? null
    const groupStart = runBroken || author !== lastAuthor
    const showName = isGroup && !item.mine && groupStart && item.message.kind !== "system"
    rows.push({
      type: "row",
      id: item.message.clientId ?? item.message.id,
      item,
      showName,
      groupStart,
      groupEnd: false,
      when,
    })
    lastAuthor = author
  }
  for (const [i, row] of rows.entries()) {
    if (row.type !== "row") continue
    const next = rows[i + 1]
    row.groupEnd =
      !next ||
      next.type !== "row" ||
      (next.item.message.from?.id ?? null) !== (row.item.message.from?.id ?? null)
  }
  return rows
}

export function useConvoMeta(
  roomId: string,
  roomKind: RoomKind,
  peer: PersonDTO | undefined,
  items: ChatItem[],
): ConvoMeta {
  const match = useThreadForRoom(roomKind, roomId)
  const { t } = useT("conversation")
  return useMemo<ConvoMeta>(() => {
    if (match) {
      return {
        kind: match.kind,
        title: match.title,
        members: match.members,
        roomId,
        muted: match.muted ?? false,
        channel: match.channel === true,
        peerId: match.peer?.id,
        peerName: match.peer?.name,
        peerHandle: match.peer?.handle ?? null,
        peerAvatarUrl: match.peer?.avatarUrl ?? null,
        peerAvatar: match.peer?.avatar ?? null,
      }
    }
    if (roomKind === "dm") {
      const fromItems = items.find((it) => !it.mine)?.message.from
      const p = peer ?? fromItems
      const title = p
        ? p.name.trim() !== ""
          ? p.name
          : p.handle
            ? `@${p.handle}`
            : t("header.direct_message")
        : t("header.direct_message")
      return {
        kind: "dm",
        title,
        members: 0,
        roomId,
        peerId: p?.id,
        peerName: p?.name,
        peerHandle: p?.handle ?? null,
        peerAvatarUrl: p?.avatarUrl ?? null,
        peerAvatar: p?.avatar ?? null,
      }
    }
    if (roomKind === "report") {
      return { kind: "report", title: t("header.report_chat"), members: 0, roomId, muted: false }
    }
    if (roomKind === "group") {
      return { kind: "group", title: t("header.group_chat"), members: 0, roomId }
    }
    return { kind: "cleanup", title: t("header.crew_chat"), members: 0, roomId }
  }, [match, roomKind, peer, items, t, roomId])
}
