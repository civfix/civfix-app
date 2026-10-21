import { readFileSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"
import type { PostCounts, PostViewer } from "@civfix/contract"
import {
  buildPostActionMenuModel,
  buildPostActionModel,
  formatPostActionCount,
  postActionButtonWidth,
  postActionCountGap,
  postActionGlyphInset,
  postActionHaloInset,
  postActionHaloOverhang,
  postActionLayout,
  postActionRowWidth,
  type PostActionVariant,
} from "../../primitives/postActionModel"

const counts: PostCounts = {
  likes: 1240,
  reposts: 8,
  replies: 23,
  saves: 4,
}

const viewer: PostViewer = {
  liked: true,
  reposted: false,
  saved: true,
}

const BAR = readFileSync(new URL("../../primitives/PostActionBar.tsx", import.meta.url), "utf8")

/** Text between two markers, so a grep can be scoped to one style block or one JSX subtree. */
const between = (source: string, from: string, to: string): string => {
  const start = source.indexOf(from)
  expect(start, `marker "${from}" is gone - re-scope the guard, do not delete it`).toBeGreaterThan(-1)
  const end = source.indexOf(to, start + from.length)
  expect(end, `marker "${to}" is gone - re-scope the guard, do not delete it`).toBeGreaterThan(-1)
  return source.slice(start, end)
}

describe("PostActionBar densities", () => {
  it("gives a post Reply, Repost and Like in reading order, with Share pinned at the end", () => {
    const timeline = postActionLayout("timeline")
    expect(timeline.keys).toEqual(["comment", "repost", "like", "share"])
    expect(timeline.trailing).toBe("share")
    expect(timeline.showCounts).toBe(true)
  })

  it("keeps Save off the row: it lives in the post's menu", () => {
    for (const variant of ["timeline", "reply"] as const) {
      expect(postActionLayout(variant).keys).not.toContain("save")
    }
  })

  it("trims a reply to Reply and Like", () => {
    expect(postActionLayout("reply").keys).toEqual(["comment", "like"])
    expect(postActionLayout("reply").trailing).toBeUndefined()
  })

  it("carries the whole 44pt target in the box on every density, because rn-web drops hitSlop", () => {
    for (const variant of ["timeline", "reply"] as const) {
      expect(postActionLayout(variant).target).toEqual({ minWidth: 44, minHeight: 44 })
    }
  })

  it("names only keys the model actually builds", () => {
    const built = new Set(buildPostActionModel({ postId: "post-1", counts, viewer }).map((action) => action.key))
    for (const variant of ["timeline", "reply"] as const) {
      for (const key of postActionLayout(variant).keys) expect(built.has(key)).toBe(true)
    }
  })
})

describe("PostActionBar model", () => {
  it("prints exact counts and keeps the save count private", () => {
    const model = buildPostActionModel({ postId: "post-1", counts, viewer })
    expect(model.map((action) => action.countLabel)).toEqual(["1,240", "8", "23", null, null])
    expect(model.find((action) => action.key === "like")?.active).toBe(true)
    expect(model.find((action) => action.key === "share")?.sharePath).toBe("/post/post-1")
  })

  it("calls each interaction with the current viewer state", () => {
    const onLike = vi.fn()
    const onRepost = vi.fn()
    const onComment = vi.fn()
    const model = buildPostActionModel({ postId: "post-1", counts, viewer }, { onLike, onRepost, onComment })
    model.find((action) => action.key === "like")?.onPress?.()
    model.find((action) => action.key === "repost")?.onPress?.()
    model.find((action) => action.key === "comment")?.onPress?.()
    expect(onLike).toHaveBeenCalledWith(true)
    expect(onRepost).toHaveBeenCalledWith(false)
    expect(onComment).toHaveBeenCalledOnce()
  })

  it("formats counts in full below ten thousand and compacts only above it", () => {
    expect(formatPostActionCount(0)).toBe("0")
    expect(formatPostActionCount(999)).toBe("999")
    expect(formatPostActionCount(1_204)).toBe("1,204")
    expect(formatPostActionCount(9_999)).toBe("9,999")
    expect(formatPostActionCount(12_400)).toBe("12K")
    expect(formatPostActionCount(1_250_000)).toBe("1.3M")
  })

  it("formats in the reader's locale", () => {
    expect(formatPostActionCount(1_204, "de")).toBe("1.204")
    const model = buildPostActionModel({ postId: "p", counts, viewer }, {}, { locale: "de" })
    expect(model.find((action) => action.key === "like")?.countLabel).toBe("1.240")
  })

  it("hides zero labels", () => {
    const model = buildPostActionModel({
      postId: "post-empty",
      counts: { likes: 0, reposts: 0, replies: 0, saves: 0 },
      viewer: { liked: false, reposted: false, saved: false },
    })
    expect(model.map((action) => action.countLabel)).toEqual([null, null, null, null, null])
  })

  it("omits only the requested keys and keeps the rest in canonical order", () => {
    const model = buildPostActionModel({ postId: "post-1", counts, viewer }, {}, { omit: ["save"] })
    expect(model.map((action) => action.key)).toEqual(["like", "repost", "comment", "share"])
    expect(buildPostActionModel({ postId: "post-1", counts, viewer }, {}, { omit: [] }))
      .toEqual(buildPostActionModel({ postId: "post-1", counts, viewer }))
  })

  it("models an accessible repost and quote popover", () => {
    const labels = { repost: "Repost", undoRepost: "Undo repost", quote: "Quote post" }
    expect(buildPostActionMenuModel(false, labels)).toEqual([
      { key: "repost", label: "Repost" },
      { key: "quote", label: "Quote post" },
    ])
    expect(buildPostActionMenuModel(true, labels)[0]).toEqual({ key: "repost", label: "Undo repost" })
  })

  it("changes the glyph and count in place, with no pop or spin", () => {
    expect(BAR).not.toContain("Animated")
    expect(BAR).not.toContain("rotate")
  })
})

describe("PostActionBar geometry", () => {
  const variants: readonly PostActionVariant[] = ["timeline", "reply"]

  it("keeps every halo between its glyph and its tap target, centred on a whole pixel", () => {
    for (const variant of variants) {
      const layout = postActionLayout(variant)
      expect(layout.haloSize).toBeLessThan(layout.target.minWidth)
      expect(layout.haloSize).toBeGreaterThan(layout.glyphSize)
      expect(Number.isInteger(postActionHaloInset(layout))).toBe(true)
    }
  })

  it("collapses the glyph inset to (target - glyph) / 2, so one margin cancels both row edges", () => {
    for (const variant of variants) {
      const layout = postActionLayout(variant)
      expect(postActionHaloInset(layout) + postActionHaloOverhang(layout)).toBe(postActionGlyphInset(layout))
      expect(postActionGlyphInset(layout)).toBe((layout.target.minWidth - layout.glyphSize) / 2)
      expect(postActionButtonWidth(layout)).toBe(layout.target.minWidth)
      expect(postActionCountGap(layout)).toBe(postActionHaloOverhang(layout))
    }
  })

  it("prices a counted button off the GLYPH, never off the disc", () => {
    const timeline = postActionLayout("timeline")
    const count = 26.2
    expect(postActionButtonWidth(timeline, count)).toBe(
      postActionGlyphInset(timeline) + timeline.glyphSize + postActionCountGap(timeline) + count,
    )
    const inFlow = 2 * postActionHaloInset(timeline) + timeline.haloSize + timeline.gap + count
    expect(postActionButtonWidth(timeline, count)).toBeLessThan(inFlow)
  })

  it("charges the trailing action its spacer's gap", () => {
    const timeline = postActionLayout("timeline")
    const reply = postActionLayout("reply")
    expect(postActionRowWidth(timeline, {})).toBe(timeline.keys.length * 44 + timeline.keys.length * timeline.gap)
    expect(postActionRowWidth(reply, {})).toBe(reply.keys.length * 44 + (reply.keys.length - 1) * reply.gap)
  })

  it("lays the box out around the GLYPH and draws the halo absolutely", () => {
    const box = between(BAR, "function buildBoxStyles", "const BOX_STYLES")
    expect(box).toContain("paddingLeft: postActionGlyphInset(layout)")
    expect(box).toContain("gap: postActionCountGap(layout)")
    expect(box).toContain('position: "absolute"')
    expect(box).not.toContain("paddingHorizontal")
    expect(box).not.toContain("paddingRight")
  })

  it("runs the halo on the house curve", () => {
    const halo = between(BAR, "const HALO_TRANSITION", "const RING_FOOTPRINT")
    expect(halo).toContain('transitionProperty: "background-color"')
    expect(halo).toContain("transitionTimingFunction: EASE_STANDARD_CSS")
    expect(between(BAR, "{(state) => (", "</Pressable>")).toContain("HALO_TRANSITION")
  })

  it("gives the 44pt hit box the radius its halo owns, so the focus ring is not a square on a circle", () => {
    expect(between(BAR, "  action: {", "  haloHovered:")).toContain("borderRadius: t.radius.pill")
  })

  it("gives the count a shrink path, so an over-constrained row truncates instead of colliding", () => {
    expect(between(BAR, "  count: {", "}")).toContain("flexShrink: 1")
    expect(between(BAR, "{layout.showCounts && action.countLabel != null ? (", "</Text>")).toContain("numberOfLines={1}")
  })

  it("cancels the row's inset in the bar itself, so the first glyph sits on the text edge", () => {
    expect(BAR).toContain("marginLeft: -postActionGlyphInset(layout)")
    expect(BAR).toContain("marginRight: -postActionGlyphInset(layout)")
  })

  it("tints each halo with the neutral fill, never a hue", () => {
    expect(BAR).toContain("haloHovered: { backgroundColor: t.colors.fill }")
    expect(BAR).toContain("haloPressed: { backgroundColor: t.colors.fillPressed }")
    const tints = between(BAR, "  haloHovered:", "  glyph:")
    expect(tints).not.toMatch(/t\.colors\.(bloom|moss|sky|sun|lilac|brand|action)/)
    expect(tints).not.toMatch(/#[0-9a-fA-F]{3,8}/)
  })
})

describe("PostActionBar opens the repost choice through the house popover", () => {
  it("measures the repost button itself and anchors the shared menu to it", () => {
    expect(BAR).toContain("usePopoverAnchor(openRepostMenuAt)")
    expect(BAR).toContain('buttonRef={action.key === "repost" ? repostAnchorRef : undefined}')
    expect(BAR).toContain("anchorRect={repostAnchor}")
  })

  it("still opens CENTRED when the trigger cannot be measured", () => {
    expect(BAR).toContain("if (measureRepostAnchor()) return")
    expect(BAR).toMatch(/setRepostAnchor\(null\)\s+setRepostMenuOpen\(true\)/)
  })

  it("builds its rows from the shared model with the feed row's own two glyphs", () => {
    expect(BAR).toContain("buildPostActionMenuModel(reposted, {")
    expect(BAR).toContain('repost: "Repeat2"')
    expect(BAR).toContain('quote: "MessageCircle"')
    expect(BAR).toContain("<PopoverMenu")
    expect(BAR).toContain('accessibilityLabel={t("post_actions.menu_label")}')
  })

  it("carries no menu presentation of its own", () => {
    expect(BAR).not.toContain("<Modal")
    expect(BAR).not.toContain('"./PostActionMenu"')
    expect(BAR).not.toContain("measureInWindow")
  })

  it("reposts directly when the host gave it nowhere to quote to", () => {
    expect(BAR).toMatch(/if \(!onQuote\) \{\s*repostMutate\(currently\)/)
  })
})

describe("a viewer cannot repost their own post, and the row says so", () => {
  it("leaves the repost action handler-less while keeping its count", () => {
    const model = buildPostActionModel(
      { postId: "post-mine", counts, viewer },
      { onLike: vi.fn(), onComment: vi.fn(), onShare: vi.fn() },
    )
    const repost = model.find((action) => action.key === "repost")
    expect(repost?.onPress).toBeUndefined()
    expect(repost?.countLabel).toBe("8")
  })

  it("draws a handler-less action in the disabled ink and announces it disabled", () => {
    expect(BAR).toMatch(/onRepost: isOwnPost\s*\?\s*undefined/)
    expect(BAR).toContain("const unavailable = disabled || !action.onPress")
    expect(BAR).toContain("accessibilityState={{ selected: action.active, disabled: unavailable }}")
    expect(BAR).toContain("unavailable ? t.colors.text3 : color")
  })

  it("still shows the count beside the disabled glyph", () => {
    const count = between(BAR, "{layout.showCounts && action.countLabel != null ? (", "</Text>")
    expect(count).not.toContain("unavailable")
    expect(BAR).toContain("const isOwnPost = authorId != null && viewerId != null && authorId === viewerId")
  })

  it("carries the same bar on a thread's focal post and its replies, so the rule holds there too", () => {
    for (const rel of ["../thread/ThreadFocalPost.tsx", "../thread/ThreadReplyRow.tsx"]) {
      const source = readFileSync(new URL(rel, import.meta.url), "utf8")
      expect(source, rel).toContain("<PostActionBar")
      expect(source, rel).toContain("authorId={repostSubjectAuthorId(post)}")
    }
  })
})
