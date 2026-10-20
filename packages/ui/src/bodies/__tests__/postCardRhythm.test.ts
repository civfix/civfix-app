/**
 * The byline's overflow button: one row-height box whose width carries the 44pt target, a halo matching
 * the action row's, and a web-only growth that hands its own height back.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { ICON_SIZE } from "../../typography/Icon"
import { POST_CARD_RHYTHM, postCardGeometry } from "../../primitives/postCardRhythm"
import { postActionLayout } from "../../primitives/postActionModel"

const r = POST_CARD_RHYTHM
const OVERFLOW_BUTTON_SOURCE = readFileSync(
  new URL("../../primitives/PostOverflowButton.tsx", import.meta.url),
  "utf8",
)

function styleBlock(name: string, source: string): string {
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
