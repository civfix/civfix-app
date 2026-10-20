import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const src = strip(read("../ListRow.tsx"))
const index = strip(read("../index.ts"))

const num = (name: string): number =>
  Number.parseFloat(new RegExp(`const ${name} = ([0-9.]+)`).exec(src)?.[1] ?? "NaN")

const styleBlock = (name: string): string => {
  const found = new RegExp(`\\n  ${name}: \\{([\\s\\S]*?)\\n  \\},`).exec(src)
  if (!found || found[1] === undefined) throw new Error(`style "${name}" not found`)
  return found[1]
}

describe("ListRow is the one row geometry every list shares", () => {
  it("stands 56 tall (64 with meta) on a 40pt leading slot", () => {
    expect(num("LIST_LEADING")).toBe(40)
    expect(num("LIST_ROW_MIN_HEIGHT")).toBe(56)
    expect(num("LIST_ROW_META_MIN_HEIGHT")).toBe(64)
    expect(styleBlock("row")).toContain("minHeight: LIST_ROW_MIN_HEIGHT")
    expect(styleBlock("leading")).toContain("width: LIST_LEADING")
    expect(styleBlock("leading")).toContain("height: LIST_LEADING")
  })

  it("derives the divider inset from the geometry instead of restating 68", () => {
    expect(src).toContain('export const LIST_DIVIDER_INSET = space["4"] + LIST_LEADING + space["3"]')
  })

  it("spends every dimension on a token, never on a bare number", () => {
    for (const name of ["row", "meta"]) {
      expect(styleBlock(name), name).not.toMatch(/(padding|margin|gap)[A-Za-z]*: [0-9]/)
    }
    expect(styleBlock("row")).toContain('gap: t.space["3"]')
    expect(styleBlock("row")).toContain('paddingVertical: t.space["3"]')
    expect(styleBlock("row")).toContain('paddingHorizontal: t.space["4"]')
    expect(styleBlock("meta")).toContain("gap: t.space.hair")
  })

  it("hardcodes no colour", () => {
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
  })

  it("reads the scheme at render time, never the static theme", () => {
    expect(src).not.toMatch(/import \{[^}]*\b(theme|colors|chrome|shadows)\b[^}]*\} from "\.\.\/theme"/)
  })

  it("sets an item's title in headline and a setting's label in body, two lines by default", () => {
    expect(src).toContain('variant={setting ? "body" : "headline"}')
    expect(src).toContain("numberOfLines={titleLines ?? 2}")
    expect(src).not.toMatch(/fontSize:/)
  })

  it("renders a string sub as a footnote meta (one line on an item, wrapped on a setting) and a node sub as authored", () => {
    expect(src).toContain('typeof sub === "string"')
    expect(src).toContain("numberOfLines={setting ? undefined : 1}")
  })

  it("drops an action line beneath the text column when a footer is given", () => {
    expect(src).toContain("{footer ? <View style={styles.footer}>{footer}</View> : null}")
    expect(styleBlock("footer")).toContain('paddingLeft: LIST_LEADING + t.space["3"]')
    expect(styleBlock("line")).toContain('flexDirection: "row"')
    expect(styleBlock("line")).toContain('alignItems: "center"')
    expect(styleBlock("row")).toContain('justifyContent: "center"')
  })

  it("renders a string trailing as a footnote value and a node trailing as authored", () => {
    expect(src).toContain('typeof trailing === "string"')
    expect(src).toContain('variant={setting ? "body" : "footnote"}')
    expect(src).toContain("color={setting ? t.colors.text2 : undefined}")
    expect(styleBlock("trailing")).toContain("flexShrink: 0")
  })

  it("is a plain View without onPress and a ringed button with it", () => {
    expect(src).toContain("if (!onPress) {")
    expect(src).toContain('accessibilityRole={external ? "link" : "button"}')
    expect(src).toContain("{...focusRingProps}")
    expect(src).toContain("accessibilityLabel={accessibilityLabel ?? title}")
  })

  it("answers a press and a web hover with the fill", () => {
    expect(styleBlock("pressed")).toContain("backgroundColor: t.colors.fill")
    expect(styleBlock("hovered")).toContain("backgroundColor: t.colors.fill")
    expect(src).toContain("webHover(state) ? styles.hovered : null")
    expect(src).toContain("state.pressed ? styles.pressed : null")
  })

  it("draws the chevron at the small icon step on the tertiary ink", () => {
    expect(src).toContain('<Icon icon={iconMap.ChevronRight} size="sm" color={t.colors.text3} />')
  })
})

describe("RowIcon is the bare leading glyph of a settings or action row", () => {
  it("draws no tinted tile: the glyph sits bare in the secondary ink, or danger for a destructive row", () => {
    expect(src).not.toMatch(/tile[A-Z]?\w*: \{/)
    expect(src).toContain('color={tone === "danger" ? t.colors.danger : t.colors.text2}')
  })

  it("takes a semantic icon name so a caller needs no lucide import", () => {
    expect(src).toContain("icon: IconName")
    expect(src).toContain('<Icon icon={iconMap[icon]} size="md"')
  })

  it("fills the 40pt leading slot", () => {
    expect(src).toMatch(/<View style=\{styles\.leading\}>\s*<Icon icon=\{iconMap\[icon\]\}/)
  })
})

describe("the package publishes the row and its geometry", () => {
  it("exports ListRow, RowIcon and the geometry constants", () => {
    expect(index).toContain(
      'export { ListRow, RowIcon, LIST_LEADING, LIST_ROW_MIN_HEIGHT, LIST_ROW_META_MIN_HEIGHT, SETTING_ROW_MIN_HEIGHT, LIST_DIVIDER_INSET } from "./ListRow"',
    )
    expect(index).toContain('export type { ListRowProps, ListRowToggle, ListRowVariant, RowIconProps, RowIconTone } from "./ListRow"')
  })
})
