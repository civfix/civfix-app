import { ICON_SIZE, type IconSize } from "../typography/Icon"
/**
 * The post byline's one-line geometry and the overflow (⋯) button that ends it. The overflow box is exactly
 * the byline's height because Android hit-testing stops at an ancestor's bounds, so a taller box would let
 * taps above and below it open the post instead of the menu; the 44pt floor is spent on its width, and its
 * halo is absolute decoration that may overhang. Kept free of react-native imports so it unit-tests under
 * vitest.
 */
import { postActionLayout } from "./postActionModel"
import { MIN_TOUCH_TARGET } from "../theme/touchTarget"

const TIMELINE_ACTIONS = postActionLayout("timeline")

export interface PostCardRhythm {
  /** The name's lineHeight (20) plus a hair, so a one-line byline is text-height and nothing more. */
  metaRowMinHeight: number
  overflowTarget: number
  overflowGlyph: IconSize
  overflowBoxHeight: number
  /** The action row's halo, so both circular affordances on a post match by construction. */
  overflowHalo: number
  overflowHaloLeft: number
  /** Negative: the absolute, decorative disc overhangs the text row while the glyph stays inside the box. */
  overflowHaloTop: number
  /** The button's own padding, so its glyph (not its box) is flush with the row inset. */
  overflowOverhang: number
}

export function postCardGeometry(): PostCardRhythm {
  const metaRowMinHeight = 22
  const overflowTarget = MIN_TOUCH_TARGET
  const overflowGlyph: IconSize = "md"
  return {
    metaRowMinHeight,
    overflowTarget,
    overflowGlyph,
    overflowBoxHeight: metaRowMinHeight,
    overflowHalo: TIMELINE_ACTIONS.haloSize,
    overflowHaloLeft: (overflowTarget - TIMELINE_ACTIONS.haloSize) / 2,
    overflowHaloTop: (metaRowMinHeight - TIMELINE_ACTIONS.haloSize) / 2,
    overflowOverhang: (overflowTarget - ICON_SIZE[overflowGlyph]) / 2,
  }
}

/** Hoisted: the geometry never varies, so no component may rebuild it per render. */
export const POST_CARD_RHYTHM: PostCardRhythm = postCardGeometry()
