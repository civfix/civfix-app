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

  it("cancels the row's inset in the bar itself, so the first glyph sits on the text edge", () => {
    expect(BAR).toContain("marginLeft: -postActionGlyphInset(layout)")
    expect(BAR).toContain("marginRight: -postActionGlyphInset(layout)")
  })

  it("tints each halo with the neutral fill, never a hue", () => {
    expect(BAR).toContain("haloHovered: { backgroundColor: t.colors.fill }")
    expect(BAR).toContain("haloPressed: { backgroundColor: t.colors.fillPressed }")
  })
})

describe("PostActionBar opens the repost choice through the house popover", () => {
  it("measures the repost button itself and anchors the shared menu to it", () => {
    expect(BAR).toContain("usePopoverAnchor(openRepostMenuAt)")
    expect(BAR).toContain('buttonRef={action.key === "repost" ? repostAnchorRef : undefined}')
    expect(BAR).toContain("anchorRect={repostAnchor}")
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
})
