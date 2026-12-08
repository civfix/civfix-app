import { describe, expect, it } from "vitest"
import type { ChatMessageDTO } from "@civfix/contract"
import type { ChatItem } from "../../../helpers"
import {
  TIME_BREAK_GAP_MS,
  buildRenderItems,
  type BreakLabel,
  type RenderItem,
} from "../conversationModel"
import { tokenizeChatBody, trimAroundEmbeds, type ChatBodyToken } from "../chatLinks"

const DAY = "2026-07-24"
const at = (hour: number, minute: number, day = 24): string =>
  new Date(2026, 6, day, hour, minute).toISOString()

function item(id: string, createdAt: string, fromId: string, mine = false): ChatItem {
  const message: ChatMessageDTO = {
    id,
    cleanupId: "room",
    createdAt,
    kind: "text",
    body: id,
    from: { id: fromId, name: fromId, followers: 0, following: 0, isFollowing: false },
    reactions: [],
    mentions: [],
  }
  return { message, mine, pending: false, failed: false }
}

const label: BreakLabel = (day, iso) => `${day} @ ${iso}`
const labels = { today: "Today", yesterday: "Yesterday", locale: "en-US", now: DAY }

const shape = (rows: RenderItem[]): string[] =>
  rows.map((row) =>
    row.type === "sep"
      ? "|"
      : row.type === "row"
        ? `${row.item.message.id}${row.groupStart ? "^" : ""}${row.groupEnd ? "$" : ""}`
        : "typing",
  )

describe("buildRenderItems carries time as breaks between runs", () => {
  it("opens each day with a break that names the day and the first message's time", () => {
    const rows = buildRenderItems(
      [item("a", at(20, 34, 23), "rosa"), item("b", at(9, 0), "rosa")],
      true,
      labels,
      label,
    )
    const breaks = rows.filter((row) => row.type === "sep").map((row) => row.label)
    expect(breaks).toEqual([`Yesterday @ ${at(20, 34, 23)}`, `Today @ ${at(9, 0)}`])
    expect(shape(rows)).toEqual(["|", "a^$", "|", "b^$"])
  })

  it("starts a new break after a pause of 15 minutes or more inside one day, and not before", () => {
    const rows = buildRenderItems(
      [item("a", at(9, 0), "rosa"), item("b", at(9, 14), "rosa"), item("c", at(9, 29), "rosa")],
      true,
      labels,
      label,
    )
    expect(TIME_BREAK_GAP_MS).toBe(15 * 60_000)
    expect(shape(rows)).toEqual(["|", "a^", "b$", "|", "c^$"])
    const timeBreak = rows[3]
    expect(timeBreak?.type === "sep" && timeBreak.label).toBe(`Today @ ${at(9, 29)}`)
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length)
  })

  it("resets the sender run at a break, so the same sender's next message starts a new run with a name", () => {
    const rows = buildRenderItems(
      [item("a", at(9, 0), "rosa"), item("b", at(9, 20), "rosa")],
      true,
      labels,
      label,
    )
    const runs = rows.filter((row) => row.type === "row")
    expect(runs.map((row) => row.showName)).toEqual([true, true])
    expect(runs.map((row) => row.groupStart)).toEqual([true, true])
    expect(runs.map((row) => row.groupEnd)).toEqual([true, true])
  })

  it("keeps a back-and-forth inside the gap as runs with no break between them", () => {
    const rows = buildRenderItems(
      [item("a", at(9, 0), "rosa"), item("b", at(9, 5), "me", true), item("c", at(9, 10), "rosa")],
      true,
      labels,
      label,
    )
    expect(shape(rows)).toEqual(["|", "a^$", "b^$", "c^$"])
    expect(rows.filter((row) => row.type === "row").map((row) => row.showName)).toEqual([
      true,
      false,
      true,
    ])
  })

  it("stamps every row with its own day and time, from the day labels the rows were built with", () => {
    const items = [item("a", at(20, 34, 23), "rosa"), item("b", at(9, 0), "rosa")]
    const when = (rows: RenderItem[]) =>
      rows.flatMap((row) => (row.type === "row" ? [row.when] : []))
    expect(when(buildRenderItems(items, true, labels, label))).toEqual([
      `Yesterday @ ${at(20, 34, 23)}`,
      `Today @ ${at(9, 0)}`,
    ])
    const nextDay = { ...labels, now: "2026-07-25" }
    expect(when(buildRenderItems(items, true, nextDay, label))[1]).toBe(`Yesterday @ ${at(9, 0)}`)
  })

  it("without a break label, draws day separators only, as the pinned and legacy callers expect", () => {
    const rows = buildRenderItems(
      [item("a", at(9, 0), "rosa"), item("b", at(11, 0), "rosa")],
      true,
      labels,
    )
    expect(shape(rows)).toEqual(["|", "a^", "b$"])
    expect(rows[0]?.type === "sep" && rows[0].label).toBe("Today")
  })
})

describe("trimAroundEmbeds drops a link the bubble already shows as a card", () => {
  const url = "https://civfix.org/pin/r1"
  const tokens = (body: string): ChatBodyToken[] => tokenizeChatBody(body, {})
  const text = (kept: ChatBodyToken[]): string => kept.map((token) => token.text).join("")

  it("removes the embedded URL and the whitespace it leaves at the end", () => {
    const kept = trimAroundEmbeds(tokens(`on our route: ${url}`), new Set([url]))
    expect(text(kept)).toBe("on our route:")
    expect(kept.some((token) => token.kind === "link")).toBe(false)
  })

  it("keeps a link that has no card", () => {
    const other = "https://example.org/a"
    const kept = trimAroundEmbeds(tokens(`see ${other} and ${url}`), new Set([url]))
    expect(text(kept)).toBe(`see ${other} and`)
    expect(kept.filter((token) => token.kind === "link").map((token) => token.text)).toEqual([
      other,
    ])
  })

  it("closes the gap a mid-text card leaves to one space", () => {
    expect(text(trimAroundEmbeds(tokens(`see ${url} for the spot`), new Set([url])))).toBe(
      "see for the spot",
    )
  })

  it("keeps a line break that sat beside the dropped link", () => {
    expect(text(trimAroundEmbeds(tokens(`look\n${url}\nfixed?`), new Set([url])))).toBe(
      "look\nfixed?",
    )
  })

  it("leaves no blank line or stray space when two cards lead the text", () => {
    const second = "https://civfix.org/cleanups/e1"
    const kept = trimAroundEmbeds(
      tokens(`${url} ${second}\nboth near the park`),
      new Set([url, second]),
    )
    expect(text(kept)).toBe("both near the park")
  })

  it("leaves nothing when the cards were the whole message", () => {
    const second = "https://civfix.org/cleanups/e1"
    expect(trimAroundEmbeds(tokens(`${url} ${second}`), new Set([url, second]))).toEqual([])
  })

  it("keeps the space between a mention and the text after a dropped link", () => {
    const kept = trimAroundEmbeds(
      tokenizeChatBody(`@rosa ${url} is this yours`, { mentions: new Map([["rosa", "u1"]]) }),
      new Set([url]),
    )
    expect(kept.map((token) => token.kind)).toEqual(["mention", "text"])
    expect(text(kept)).toBe("@rosa is this yours")
  })

  it("keeps every link when nothing was embedded", () => {
    const kept = trimAroundEmbeds(tokens(`look ${url}`), new Set())
    expect(kept.map((token) => token.kind)).toEqual(["text", "link"])
    expect(text(kept)).toBe(`look ${url}`)
  })
})
