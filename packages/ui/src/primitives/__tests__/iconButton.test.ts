/**
 * IconButton imports react-native, which this package's node vitest cannot load, so its contract is pinned
 * in source: one real 44pt box on every platform (react-native-web drops hitSlop), a required accessible
 * name, and the surface circle reserved for controls over the map or a photo.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")

const BUTTON = strip(read("../IconButton.tsx"))

describe("IconButton", () => {
  it("draws its 44pt box from the touch-target floor, not from hitSlop", () => {
    expect(BUTTON).toMatch(/box: \{\s*width: MIN_TOUCH_TARGET,\s*height: MIN_TOUCH_TARGET,/)
    expect(BUTTON).not.toContain("hitSlop")
  })

  it("requires an accessible name and carries the house focus ring", () => {
    expect(BUTTON).toMatch(/accessibilityLabel: string\n/)
    expect(BUTTON).toContain('accessibilityRole="button"')
    expect(BUTTON).toContain("accessibilityLabel={accessibilityLabel}")
    // The ring sits just inside the round box, so a close button flush with a clipping sheet edge keeps it whole.
    expect(BUTTON).toContain("{...focusRingInsetProps}")
    expect(BUTTON).toMatch(/box: \{\s*width: MIN_TOUCH_TARGET,\s*height: MIN_TOUCH_TARGET,\s*borderRadius: t\.radius\.pill,/)
  })

  it("draws the surface circle only for the overlay surface, at the full touch-target size", () => {
    expect(BUTTON).toContain("export const ICON_BUTTON_OVERLAY_SIZE = MIN_TOUCH_TARGET")
    expect(BUTTON).toContain("overlay ? [styles.overlay, t.shadows.raised] : null")
    expect(BUTTON).toMatch(/overlay: \{\s*width: ICON_BUTTON_OVERLAY_SIZE,\s*height: ICON_BUTTON_OVERLAY_SIZE,\s*backgroundColor: t\.colors\.surface,/)
  })

  it("takes a named glyph size, never a pixel count", () => {
    expect(BUTTON).toContain('glyph?: Extract<IconSize, "md" | "lg">')
    expect(BUTTON).toContain("<Icon icon={icon} size={glyph}")
  })

  it.each([
    ["bodies/host/dashboard/HostedEventRow.tsx", 1],
    ["bodies/host/dashboard/CollaboratorsSection.tsx", 1],
  ])("%s draws its round icon actions through it", (rel, count) => {
    const src = strip(read(`../../${rel}`))
    expect(src.match(/<IconButton\b/g) ?? []).toHaveLength(count)
    expect(src).not.toMatch(/const [A-Z_]+_HIT_SLOP = /)
  })
})
