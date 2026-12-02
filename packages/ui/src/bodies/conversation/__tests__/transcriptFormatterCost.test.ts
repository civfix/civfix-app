import { afterEach, describe, expect, it, vi } from "vitest"
import type { ChatMessageDTO } from "@civfix/contract"
import type { ChatItem } from "../../../helpers"
import { buildRenderItems, type BreakLabel } from "../conversationModel"
import { clockTime, dayLabel } from "../../relativeTime"

function item(id: string, createdAt: string): ChatItem {
  const message: ChatMessageDTO = {
    id,
    cleanupId: "room",
    createdAt,
    kind: "text",
    body: id,
    from: { id: "rosa", name: "rosa", followers: 0, following: 0, isFollowing: false },
    reactions: [],
    mentions: [],
  }
  return { message, mine: false, pending: false, failed: false }
}

function transcript(perDay: number): ChatItem[] {
  const items: ChatItem[] = []
  for (let day = 1; day <= 20; day += 1) {
    for (let i = 0; i < perDay; i += 1) {
      items.push(item(`${day}-${i}`, new Date(2025, 10, day, 8, i * 20).toISOString()))
    }
  }
  return items
}

function buildCost(items: ChatItem[], locale: string): number {
  const construct = vi.spyOn(Intl, "DateTimeFormat")
  const breakLabel: BreakLabel = (day, iso) => `${day}, ${clockTime(iso, locale)}`
  buildRenderItems(items, true, { locale, now: "2026-07-24" }, breakLabel)
  const count = construct.mock.calls.length
  construct.mockRestore()
  return count
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("a transcript rebuild formats with a bounded number of Intl formatters", () => {
  it("builds the same few formatters for 40 messages as for 600", () => {
    const toTime = vi.spyOn(Date.prototype, "toLocaleTimeString")
    const toDate = vi.spyOn(Date.prototype, "toLocaleDateString")
    const few = buildCost(transcript(2), "en-US")
    const many = buildCost(transcript(30), "en-GB")
    expect(few).toBeGreaterThan(0)
    expect(many).toBe(few)
    expect(many).toBeLessThanOrEqual(6)
    expect(toTime).not.toHaveBeenCalled()
    expect(toDate).not.toHaveBeenCalled()
  })

  it("builds none on a rebuild in a locale it has already formatted", () => {
    buildCost(transcript(2), "de-DE")
    expect(buildCost(transcript(30), "de-DE")).toBe(0)
  })

  it("formats exactly as the Date locale methods do", () => {
    const opts = { hour: "numeric", minute: "2-digit" } as const
    for (const locale of ["en-US", "de-DE", "ja-JP"]) {
      for (const iso of [
        new Date(2026, 0, 3, 7, 5).toISOString(),
        new Date(2026, 6, 22, 23, 59).toISOString(),
        new Date(2024, 11, 31, 12, 0).toISOString(),
      ]) {
        const d = new Date(iso)
        expect(clockTime(iso, locale)).toBe(d.toLocaleTimeString(locale, opts))
        expect(dayLabel(iso, { locale, now: "2026-07-25" })).toBe(
          d.toLocaleDateString(locale, {
            weekday: "short",
            month: "short",
            day: "numeric",
            ...(d.getFullYear() === 2026 ? {} : { year: "numeric" }),
          }),
        )
      }
    }
  })
})
