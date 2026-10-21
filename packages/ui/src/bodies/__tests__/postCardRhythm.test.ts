/**
 * The byline's overflow button: one row-height box whose width carries the 44pt target, a halo matching
 * the action row's, and a web-only growth that hands its own height back.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { ICON_SIZE } from "../../typography/Icon"
import { POST_CARD_RHYTHM, postCardGeometry } from "../../primitives/postCardRhythm"
import {
  postActionGlyphInset,
  postActionLayout,
  postActionRowAvailableWidth,
  postActionRowWidth,
} from "../../primitives/postActionModel"
import { space } from "@civfix/tokens"
import { POST_AVATAR } from "../post/postLayout"

const r = POST_CARD_RHYTHM
const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const POST_CARD_SOURCE = read("../PostCard.tsx")
const BYLINE_SOURCE = read("../post/PostByline.tsx")
const OVERFLOW_BUTTON_SOURCE = readFileSync(
  new URL("../../primitives/PostOverflowButton.tsx", import.meta.url),
  "utf8",
)

function styleBlock(name: string, source: string = POST_CARD_SOURCE): string {
  const start = source.indexOf(name)
  expect(start, `${name} is gone - rename the guard, do not delete it`).toBeGreaterThan(-1)
  const open = source.indexOf("{", start)
  let depth = 0
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1
    if (source[i] === "}") {
      depth -= 1
      if (depth === 0) {
        return source.slice(open, i + 1).replace(/^\s*\/\/.*$/gm, "")
      }
    }
  }
  throw new Error(`unbalanced braces after ${name}`)
}

describe("the post byline's overflow button", () => {
  it("hoists ONE geometry - the exported constant is the function's result", () => {
    expect(postCardGeometry()).toEqual(POST_CARD_RHYTHM)
  })

  it("sizes the overflow button to the row, so it has no height for a margin to cancel", () => {
    expect(r.overflowBoxHeight).toBe(r.metaRowMinHeight)
    // The 44pt floor is spent on the width, the axis react-native-web can deliver since it drops hitSlop;
    // the height stays the row's, which keeps the button inside its parent's bounds.
    expect(r.overflowTarget).toBeGreaterThan(r.overflowBoxHeight)
    // The absolute disc may overhang; the glyph may not, or on Android a tap on it dispatches to the row
    // Pressable and opens the thread instead of the menu.
    expect(r.overflowHaloTop).toBeLessThan(0)
    expect(ICON_SIZE[r.overflowGlyph]).toBeLessThanOrEqual(r.overflowBoxHeight)
    expect(r.overflowHaloLeft).toBe((r.overflowTarget - r.overflowHalo) / 2)
    expect(r.overflowHaloTop).toBe((r.overflowBoxHeight - r.overflowHalo) / 2)
  })

  /**
   * A negative margin on the shared meta-row style is the absence-of-a-declaration that no rhythm number can
   * see. Only the source can show it.
   */
  it("gives back exactly what the web target grows, so the row's rhythm is unchanged", () => {
    const grown = styleBlock("const WEB_MORE_TARGET: ViewStyle =", OVERFLOW_BUTTON_SOURCE)
    expect(grown).toContain("height: RHYTHM.overflowTarget")
    expect(grown).toContain("marginTop: -WEB_MORE_TARGET_GROWTH")
    expect(grown).toContain("marginBottom: -WEB_MORE_TARGET_GROWTH")
    // The margin box - the only thing the meta row measures - is still the row's own text height.
    const growth = (r.overflowTarget - r.overflowBoxHeight) / 2
    expect(r.overflowTarget - growth - growth).toBe(r.overflowBoxHeight)
    // The disc has to re-centre on the taller box or it would paint `growth` px low on web.
    expect((r.overflowTarget - r.overflowHalo) / 2 - growth).toBe(r.overflowHaloTop)
    // WCAG 2.5.8 (Target Size Minimum, AA) is 24x24; the grown box is the same 44 its four siblings get.
    expect(r.overflowTarget).toBeGreaterThanOrEqual(44)
    // ...and it is big enough to CONTAIN the halo, which is the affordance the reader aims at.
    expect(r.overflowTarget).toBeGreaterThanOrEqual(r.overflowHalo)
  })

  // The avatar sits at `rowPaddingH` on the left; the overflow glyph must sit at the same inset on the
  // right, which means the 44pt box hangs out by exactly its own internal padding.
  it("hangs the overflow button out by its own glyph padding, so both insets agree", () => {
    expect(r.overflowOverhang).toBe((r.overflowTarget - ICON_SIZE[r.overflowGlyph]) / 2)
    expect(r.overflowTarget).toBeGreaterThanOrEqual(44)
  })

  // The row's two circular affordances (the "..." and each action glyph) must be the same disc, or the one
  // on the "..." reads as an oversized blob.
  it("gives the overflow button the same halo the action glyphs get, inside a bigger target", () => {
    expect(r.overflowHalo).toBe(postActionLayout("timeline").haloSize)
    expect(r.overflowHalo).toBeLessThan(r.overflowTarget)
    expect(r.overflowHalo).toBeGreaterThan(ICON_SIZE[r.overflowGlyph])
  })
})

describe("the post row's vertical rhythm", () => {
  /**
   * A negative margin on the byline's row style is the absence-of-a-declaration that no rhythm number can
   * see. Only the source can show it.
   */
  it("lets no negative margin into the byline's row, and no height-cancelling one onto its overflow button", () => {
    for (const name of ["inline: {", "stacked: {"]) {
      expect(styleBlock(name, BYLINE_SOURCE)).not.toMatch(/margin[A-Za-z]*:\s*-/)
    }
    expect(styleBlock("inline: {", BYLINE_SOURCE)).toContain("minHeight: POST_CARD_RHYTHM.metaRowMinHeight")
    const button = styleBlock("moreButton: {", OVERFLOW_BUTTON_SOURCE)
    expect(button).toContain("height: RHYTHM.overflowBoxHeight")
    expect(button).not.toContain('position: "absolute"')
    expect(button).not.toMatch(/margin(Top|Bottom|Vertical):\s*-/)
  })

  // PostMediaGrid returns null with no media, but a mounted zero-height block still spends the stack's `gap`.
  it("mounts the attachment stack, and the photo grid in it, only when there is something to show", () => {
    const attachments = read("../post/PostAttachments.tsx")
    expect(attachments).toMatch(/\} else if \(media\.length > 0\) \{\s*blocks\.push\(\s*<PostMediaGrid/)
    expect(attachments).toContain("if (blocks.length === 0) return null")
  })

  it("lands the repost strip's LABEL on the column the byline's name starts at, its glyph hanging left of it", () => {
    const strip = styleBlock("repostAttribution: {")
    expect(strip).toContain('gap: t.space["2"]')
    expect(strip).toContain('paddingLeft: POST_AVATAR + t.space["3"] - ICON_SIZE.sm - t.space["2"]')
    expect(styleBlock("stacked: {", BYLINE_SOURCE)).toContain('gap: t.space["3"]')
    expect(styleBlock("gutterRow: {")).toContain('gap: t.space["3"]')
    const glyphLeft = POST_AVATAR + space["3"] - ICON_SIZE.sm - space["2"]
    expect(glyphLeft).toBeGreaterThan(0)
    expect(glyphLeft + ICON_SIZE.sm + space["2"]).toBe(POST_AVATAR + space["3"])
  })

  // The loading rows have to reproduce a loaded row's rhythm, or the feed jumps as the placeholders go.
  it("gives the loading skeleton the same row geometry as a loaded row", () => {
    const skeleton = read("../post/PostRowSkeleton.tsx")
    const row = styleBlock("row: {")
    expect(row).toContain('paddingHorizontal: t.space["4"]')
    expect(row).toContain('paddingTop: t.space["4"]')
    expect(row).toContain('gap: t.space["2"]')
    expect(row).not.toContain("paddingBottom")
    expect(skeleton).toContain('row: { gap: t.space["2"], paddingHorizontal: t.space["4"], paddingTop: t.space["4"] }')
    expect(skeleton).toContain('byline: { flexDirection: "row", alignItems: "center", gap: t.space["3"] }')
    expect(skeleton).toContain("width: POST_AVATAR, height: POST_AVATAR")
    expect(skeleton).toMatch(/actions: \{[^}]*minHeight: MIN_TOUCH_TARGET/)
    expect(postActionLayout("timeline").minHeight).toBe(44)
    expect(styleBlock("rule: Platform.OS", skeleton)).toEqual(styleBlock("separator: Platform.OS"))
  })
})

/**
 * Whether the action row fits is not self-evident from a StyleSheet, so it is checked as arithmetic. The
 * widths are text measurements: Hanken Grotesk Medium at 13px has a digit advance of ~0.55em (7.2px), a
 * separator ~0.28em (3.7px) and a K/M/B ~0.62em (8.1px). Deliberately generous.
 */
describe("the timeline action row fits the narrowest supported screen", () => {
  const timeline = postActionLayout("timeline")
  const SCREEN = 375
  const rowPaddingH = space["4"]
  const stacked = postActionRowAvailableWidth(timeline, { screenWidth: SCREEN, rowPaddingH, gutterWidth: 0 })
  const gutter = postActionRowAvailableWidth(timeline, {
    screenWidth: SCREEN,
    rowPaddingH,
    gutterWidth: POST_AVATAR + space["3"],
  })
  const label = (text: string): number =>
    [...text].reduce((w, ch) => w + (/[.,]/.test(ch) ? 3.7 : /[KMB]/.test(ch) ? 8.1 : 7.2), 0)

  it("measures the column the row actually has, negative margins included", () => {
    expect(styleBlock("row: {")).toContain('paddingHorizontal: t.space["4"]')
    expect(stacked).toBe(SCREEN - 2 * rowPaddingH + 2 * postActionGlyphInset(timeline))
    expect(gutter).toBe(stacked - (POST_AVATAR + space["3"]))
  })

  it("fits a popular post with room to spare, in either layout", () => {
    const natural = postActionRowWidth(timeline, {
      comment: label("214"),
      repost: label("88"),
      like: label("1,240"),
    })
    expect(gutter - natural).toBeGreaterThanOrEqual(12)
    expect(stacked - natural).toBeGreaterThanOrEqual(12)
  })

  it("fits an unengaged post, where every box is exactly its 44pt target", () => {
    const natural = postActionRowWidth(timeline, {})
    expect(natural).toBe(timeline.keys.length * timeline.target.minWidth + timeline.keys.length * timeline.gap)
    expect(natural).toBeLessThanOrEqual(gutter)
  })

  it("degrades by truncating a count rather than colliding, once nothing could fit", () => {
    const widest = { comment: label("9,999"), repost: label("9,999"), like: label("9,999") }
    expect(postActionRowWidth(timeline, widest)).toBeLessThanOrEqual(stacked)
    expect(postActionRowWidth(timeline, widest)).toBeGreaterThan(gutter)
    expect(postActionRowWidth(timeline, {})).toBeLessThanOrEqual(gutter)
  })
})
