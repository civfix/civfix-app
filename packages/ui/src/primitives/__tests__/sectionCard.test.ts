import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const src = strip(read("../SectionCard.tsx"))
const index = strip(read("../index.ts"))

const styleBlock = (name: string): string => {
  const found = new RegExp(`\\n  ${name}: \\{([\\s\\S]*?)\\n  \\},`).exec(src)
  if (!found || found[1] === undefined) throw new Error(`style "${name}" not found`)
  return found[1]
}

const headerSrc = strip(read("../SectionHeader.tsx"))

const headerBlock = (name: string): string => {
  const found = new RegExp(`\\n  ${name}: \\{([\\s\\S]*?)\\n  \\},`).exec(headerSrc)
  if (!found || found[1] === undefined) throw new Error(`header style "${name}" not found`)
  return found[1]
}

describe("the section label is the shared SectionHeader", () => {
  it("renders the label through SectionHeader instead of an eyebrow of its own", () => {
    expect(src).toContain('import { SectionHeader } from "./SectionHeader"')
    expect(src).toContain("<SectionHeader title={label} trailing={trailing} />")
    expect(src).not.toMatch(/eyebrow|uppercase|letterSpacing/)
  })

  it("lays the name and its trailing element on ONE line", () => {
    const row = headerBlock("row")
    expect(row).not.toContain("flexWrap")
    expect(row).toContain('justifyContent: "space-between"')
    expect(row).toContain('alignItems: "center"')
    expect(row).toContain('gap: t.space["2"]')
  })

  it("lets the name shrink rather than push the trailing element down, which never grows", () => {
    expect(headerBlock("title")).toContain("flexShrink: 1")
    expect(headerBlock("trailing")).toContain("flexShrink: 0")
    expect(headerBlock("trailing")).not.toContain("flexGrow")
  })

  it("sets the name in the sentence-case footnote 600 style, more space above than below", () => {
    expect(headerSrc).toContain('<Text variant="footnoteStrong"')
    expect(headerBlock("row")).toContain('marginBottom: t.space["2"]')
    expect(headerSrc).not.toMatch(/fontSize|letterSpacing|textTransform/)
  })

  it("labels the section with a real heading at level 2", () => {
    expect(headerSrc).toContain('accessibilityRole="header"')
    expect(headerSrc).toContain("level = 2")
    expect(headerSrc).toContain("headingLevel(level)")
  })
})

describe('variant="list" turns the card into a divided row stack', () => {
  it("drops the padding, since the rows carry their own, and clips them to the radius", () => {
    const cardList = styleBlock("cardList")
    expect(cardList).toContain("paddingHorizontal: 0")
    expect(cardList).toContain("paddingVertical: 0")
    expect(cardList).toContain('overflow: "hidden"')
    expect(src).toContain("list ? styles.cardList : null")
  })

  it("interleaves a hairline divider between children, never around them", () => {
    expect(src).toContain('const list = variant === "list"')
    expect(src).toContain("React.Children.toArray(children).filter(Boolean)")
    expect(src).toContain("index > 0 ? <View style={rowDivider} /> : null")
    expect(styleBlock("divider")).toContain("height: StyleSheet.hairlineWidth")
    expect(styleBlock("divider")).toContain("backgroundColor: t.colors.separator")
  })

  it("insets the row dividers only when the caller asks for it", () => {
    expect(src).toContain(
      "const rowDivider = dividerInset ? [styles.divider, { marginLeft: dividerInset }] : styles.divider",
    )
    expect(styleBlock("divider")).not.toContain("marginLeft")
  })

  it("closes a listHeader with one FULL-WIDTH divider, whatever the row inset is", () => {
    const header = /\{listHeader \? \([\s\S]*?\) : null\}/.exec(src)?.[0] ?? ""
    expect(header).toContain("{listHeader}")
    expect(header).toContain("<View style={styles.divider} />")
    expect(header).not.toContain("rowDivider")
  })

  it("never carries a SegmentedControl as `trailing` - a range switch is a listHeader", () => {
    const surfaces = [
      "../../bodies/host/EventAnalyticsBody.tsx",
      "../../bodies/host/registration/GuestRsvpSheet.tsx",
      "../../../../../apps/community-web/src/components/dev/primitives-gallery.tsx",
    ]
    for (const rel of surfaces) {
      const surface = strip(read(rel))
      expect(surface, rel).toContain("<SegmentedControl")
      const trailings = surface.match(/trailing=\{[\s\S]*?\n\s*\}/g) ?? []
      for (const block of trailings) {
        expect(block, rel).not.toContain("<SegmentedControl")
      }
    }
  })

  it("leaves the padded variant rendering its children untouched", () => {
    expect(src).toMatch(
      /const rows = list \? React\.Children\.toArray\(children\)\.filter\(Boolean\) : null/,
    )
    expect(src).toMatch(/\) : \(\s*children\s*\)\}/)
  })
})

describe("the card is token-only", () => {
  it("hardcodes no colour", () => {
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
  })

  it("takes its shell from the surface, radius and separator roles, with ONE separation device", () => {
    const card = styleBlock("card")
    expect(card).toContain("backgroundColor: t.colors.surface")
    expect(card).toContain("borderRadius: t.radius.lg")
    expect(card).toContain("borderWidth: StyleSheet.hairlineWidth")
    expect(card).toContain("borderColor: t.colors.separator")
    expect(card).toContain('padding: t.space["4"]')
    expect(card).not.toContain("shadows")
  })
})

describe("the package publishes the variant", () => {
  it("exports the variant union next to the props", () => {
    expect(index).toContain(
      'export type { SectionCardProps, SectionCardVariant } from "./SectionCard"',
    )
    expect(src).toContain('export type SectionCardVariant = "padded" | "list"')
  })
})
