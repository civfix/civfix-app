import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { space } from "@civfix/tokens"
import { INLINE_EMPTY_LAYOUT, inlineEmptyHeight } from "../stateViewModel"

const source = readFileSync(new URL("../StateView.tsx", import.meta.url), "utf8")
const emptyState = source.slice(
  source.indexOf("export function EmptyState("),
  source.indexOf("export interface SignInPromptProps"),
)
const inlineBranch = emptyState.slice(
  emptyState.indexOf('if (variant === "inline") {'),
  emptyState.indexOf("<CenterBox variant={variant}>"),
)
const fullScreenBranch = emptyState.slice(emptyState.indexOf("<CenterBox variant={variant}>"))

describe("EmptyState inline layout", () => {
  it("costs no more than one list row with a meta line", () => {
    expect(inlineEmptyHeight(0)).toBe(44)
    expect(inlineEmptyHeight(1)).toBeLessThanOrEqual(64)
  })

  it("pads with the space token the compact rhythm asks for, not the full-screen one", () => {
    expect(INLINE_EMPTY_LAYOUT.paddingVertical).toBe(space["3"])
    expect(INLINE_EMPTY_LAYOUT.gap).toBe(space["3"])
  })

  it("keeps the glyph at row scale: there is no bubble to inflate the block", () => {
    expect(INLINE_EMPTY_LAYOUT.iconSize).toBeGreaterThanOrEqual(20)
    expect(INLINE_EMPTY_LAYOUT.iconSize).toBeLessThanOrEqual(24)
    expect(inlineBranch).not.toContain("IconBubble")
    expect(inlineBranch).not.toContain("styles.bubble")
  })

  it("sets the title as a headline and the copy below it as a footnote, never a title style", () => {
    expect(inlineBranch).toContain('variant="headline"')
    expect(inlineBranch).not.toMatch(/variant="title[123]"/)
    expect(inlineBranch).toContain('variant="footnote"')
    expect(INLINE_EMPTY_LAYOUT.titleLineHeight).toBe(20)
    expect(INLINE_EMPTY_LAYOUT.bodyLineHeight).toBeLessThan(INLINE_EMPTY_LAYOUT.titleLineHeight)
  })

  it("leads with the glyph on the title's line instead of stacking it", () => {
    expect(inlineBranch).toContain("styles.inlineRow")
    expect(source).toMatch(/inlineRow: \{\s*flexDirection: "row"/)
  })

  it("draws the full-screen variants with a bare glyph and a title3, no tinted bubble", () => {
    expect(fullScreenBranch).not.toContain("IconBubble")
    expect(source).not.toMatch(/bubble: \{/)
    expect(fullScreenBranch).toContain('<Icon icon={icon} size="lg" color={t.colors.text3} />')
    expect(fullScreenBranch).toContain('variant="title3"')
  })
})
