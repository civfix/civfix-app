import { describe, expect, it } from "vitest"
import { NotificationTypeSchema } from "@civfix/contract"
import type { NotificationDTO } from "@civfix/contract"
import { readFileSync } from "node:fs"
import { notificationGlyph, notificationLines, notificationListItems } from "../notificationsModel"

const note = (id: string, createdAt: string, read: boolean, extra: Partial<NotificationDTO> = {}): NotificationDTO => ({
  id,
  type: "post_like",
  title: "New like",
  body: "Rosa Delgado liked your post.",
  read,
  createdAt,
  link: null,
  ...extra,
})

/** The icon set's names, read from source: importing the map would pull react-native into a node test. */
const ICON_NAMES = new Set(
  [...readFileSync(new URL("../../typography/iconMap.ts", import.meta.url), "utf8").matchAll(/^\s+([A-Z][A-Za-z0-9]*)[,:]/gm)].map(
    (match) => match[1],
  ),
)

describe("notificationGlyph", () => {
  it("gives every notification type a glyph the icon set draws", () => {
    for (const type of NotificationTypeSchema.options) {
      expect(ICON_NAMES.has(notificationGlyph(type)), type).toBe(true)
    }
  })

  it("keeps the generic bell for system notices only, not as a silent fallback for real kinds", () => {
    const bells = NotificationTypeSchema.options.filter((type) => notificationGlyph(type) === "Bell")
    expect(bells).toEqual(["system"])
  })
})

describe("notificationLines", () => {
  it("drops the generic title when the body already names who did what", () => {
    for (const type of ["post_like", "post_repost", "post_reply", "post_quote", "post_mention", "new_follower"] as const) {
      expect(notificationLines({ type, title: "New like", body: "Rosa liked your post." })).toEqual({
        headline: "Rosa liked your post.",
        detail: null,
      })
    }
  })

  it("keeps title over body for kinds whose title carries the news", () => {
    expect(
      notificationLines({ type: "hours_logged", title: "Service hours credited", body: "3 hours were credited." }),
    ).toEqual({ headline: "Service hours credited", detail: "3 hours were credited." })
  })

  it("falls back to the title when a sentence kind arrives without a body", () => {
    expect(notificationLines({ type: "post_like", title: "New like", body: "  " })).toEqual({
      headline: "New like",
      detail: null,
    })
  })
})

describe("notificationListItems", () => {
  it("puts unread under New and read under Earlier, each newest first", () => {
    const items = notificationListItems([
      note("a", "2026-10-19T01:00:00.000Z", true),
      note("b", "2026-10-19T03:00:00.000Z", false),
      note("c", "2026-10-19T02:00:00.000Z", false),
      note("d", "2026-10-19T04:00:00.000Z", true),
    ])
    expect(items.map((item) => item.key)).toEqual(["header:new", "b", "c", "header:earlier", "d", "a"])
  })

  it("flags only the first header, and the last row of each section", () => {
    const items = notificationListItems([
      note("a", "2026-10-19T01:00:00.000Z", true),
      note("b", "2026-10-19T03:00:00.000Z", false),
      note("c", "2026-10-19T02:00:00.000Z", true),
    ])
    expect(items.flatMap((item) => (item.kind === "header" ? [[item.section, item.first]] : []))).toEqual([
      ["new", true],
      ["earlier", false],
    ])
    expect(items.flatMap((item) => (item.kind === "row" ? [[item.key, item.last]] : []))).toEqual([
      ["b", true],
      ["c", false],
      ["a", true],
    ])
  })

  it("draws no empty section, and nothing at all for no notifications", () => {
    expect(notificationListItems([note("a", "2026-10-19T01:00:00.000Z", true)])[0]).toMatchObject({
      kind: "header",
      section: "earlier",
      first: true,
    })
    expect(notificationListItems([])).toEqual([])
  })
})
