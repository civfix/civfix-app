/**
 * The ring's contrast is computed from the literals rather than trusted from a comment, so a softened ring
 * fails here. The opt-in coverage is pinned by reading source, because those modules import react-native,
 * which this package's node vitest cannot load.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { tokens, darkColor } from "@civfix/tokens"
import { ACTION_INK, makeThemeColors } from "../schemes"

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")

const affordances = read("../webAffordances.ts")
const affordancesCode = strip(affordances)
const mapControls = strip(read("../../map/MapControls.tsx"))
const expandedShell = strip(read("../../shell/ExpandedShell.tsx"))

type Rgb = readonly [number, number, number]

function rgb(hex: string): Rgb {
  const h = hex.replace("#", "")
  const at = (i: number) => parseInt(h.slice(i, i + 2), 16)
  return [at(0), at(2), at(4)] as const
}

function luminance(color: Rgb): number {
  const chan = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * chan(color[0]) + 0.7152 * chan(color[1]) + 0.0722 * chan(color[2])
}

function contrast(a: string, b: string): number {
  const la = luminance(rgb(a))
  const lb = luminance(rgb(b))
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

const GROUND = tokens.color.role.bg
const FILL = tokens.color.role.fill
const RING = tokens.color.role.actionText
const RING_DARK = darkColor.role.actionText

describe("the focus ring's ink clears 3:1 on every civfix surface", () => {
  it("is the action text ink, single-sourced with theme.colors.actionText", () => {
    expect(ACTION_INK.light).toBe(RING)
    expect(affordancesCode).toContain("export const FOCUS_RING_COLOR = ACTION_INK.light")
    expect(makeThemeColors("light").actionText).toBe(RING)
  })

  it("has a dark-scheme ink, single-sourced with the dark action text, injected under :root.dark", () => {
    expect(ACTION_INK.dark).toBe(RING_DARK)
    expect(affordancesCode).toContain("export const FOCUS_RING_COLOR_DARK = ACTION_INK.dark")
    expect(makeThemeColors("dark").actionText).toBe(RING_DARK)
    expect(affordancesCode).toContain(":root.dark")
    expect(contrast(RING_DARK, darkColor.role.bg)).toBeGreaterThanOrEqual(3)
    expect(contrast(RING_DARK, darkColor.role.surface)).toBeGreaterThanOrEqual(3)
  })

  it("measures >= 3:1 against the ground and against the fill", () => {
    expect(contrast(RING, GROUND)).toBeGreaterThanOrEqual(3)
    expect(contrast(RING, FILL)).toBeGreaterThanOrEqual(3)
  })
})

describe("text fields draw the house focus, never the browser's ring", () => {
  it("resets the reply composer's outline and draws the coral focus in every layout, not only the card", () => {
    const reply = strip(read("../../bodies/thread/ReplyComposer.tsx"))
    expect(reply).toMatch(/\[\s*webInputReset,\s*styles\.input,/)
    expect(reply).toContain("focused ? styles.inputFocused : null")
    expect(reply).not.toContain("inCard ? webInputReset")
  })

  it("does the same for the share-to-feed caption", () => {
    const share = strip(read("../../bodies/FeedShareBlock.tsx"))
    expect(share).toContain("style={[webInputReset, styles.caption, captionFocused ? inputFocusedStyle(t) : null]}")
  })
})

describe("the inset ring for round controls", () => {
  it("draws the same ring inside the control's edge, never cut off by a clipping sheet", () => {
    expect(affordancesCode).toContain('[${FOCUS_RING_ATTR}="inset"]:focus-visible{outline-offset:-${FOCUS_RING_WIDTH}px;}')
    expect(affordancesCode).toContain('dataSet: { focusRing: "inset" }')
  })
})

describe("the ring's geometry", () => {
  it("keeps the token's 3px footprint, spending 1px of it as a gap", () => {
    expect(affordancesCode).toContain("export const FOCUS_RING_OFFSET = 1")
    expect(affordancesCode).toContain(
      "export const FOCUS_RING_WIDTH = FOCUS_RING_FOOTPRINT - FOCUS_RING_OFFSET",
    )
    expect(affordancesCode).toMatch(/const FOCUS_RING_FOOTPRINT = RING_SPEC \? Number\(RING_SPEC\[1\]\) : 3/)
    expect(tokens.shadow.ring.startsWith("0 0 0 3px")).toBe(true)
  })

  it("emits the offset into the injected rule rather than a hard 0", () => {
    expect(affordancesCode).toContain("outline-offset:${FOCUS_RING_OFFSET}px")
    expect(affordancesCode).not.toContain("outline-offset:0")
  })
})

describe("the shell chrome opts in", () => {
  it("MapControls tags its stack cell and notice action; the account cluster tags BOTH profile arms", () => {
    // The stack cells (layers, locate) and the "Show all" action are raw Pressables.
    expect(mapControls).toMatch(/import \{[^}]*\bfocusRingProps\b[^}]*\} from "\.\.\/theme"/)
    expect((mapControls.match(/\{\.\.\.focusRingProps\}/g) ?? []).length).toBe(2)
    const account = readFileSync(new URL("../../shell/AccountCluster.tsx", import.meta.url), "utf8")
    expect((account.match(/\{\.\.\.focusRingProps\}/g) ?? []).length).toBe(2)
  })

  it("ExpandedShell tags the resize handle; the panel header's Back comes from the shared IconButton", () => {
    expect(expandedShell).toContain("focusRingProps")
    expect((expandedShell.match(/\{\.\.\.focusRingProps\}/g) ?? []).length).toBe(1)
    expect(expandedShell).toContain("<ScreenHeader")
  })
})
