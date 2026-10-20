import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const row = strip(read("../SettingsRow.tsx"))
const toggleRow = strip(read("../ToggleRowContent.tsx"))

const listRow = strip(read("../ListRow.tsx"))

const MIN_TOUCH_TARGET = 44
const LIST_ROW_MIN_HEIGHT = Number.parseFloat(/const LIST_ROW_MIN_HEIGHT = ([0-9.]+)/.exec(listRow)?.[1] ?? "NaN")

describe("SettingsRow", () => {
  it("is a ListRow: one row anatomy for settings and every other list", () => {
    expect(row).toContain('import { ListRow, RowIcon, LIST_DIVIDER_INSET, LIST_ROW_MIN_HEIGHT } from "./ListRow"')
    expect(row).toContain("export const SETTINGS_ROW_MIN_HEIGHT = LIST_ROW_MIN_HEIGHT")
    expect(row).toContain("<ListRow")
  })

  it("clears the 44pt touch-target floor from its own box, not from hitSlop", () => {
    expect(LIST_ROW_MIN_HEIGHT).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET)
    expect(row).toContain("minHeight: SETTINGS_ROW_MIN_HEIGHT")
    expect(row).not.toContain("hitSlop")
  })

  it("renders the SHARED switch seam rather than a second pill implementation", () => {
    expect(row).toContain('import { ToggleRowContent } from "./ToggleRowContent"')
    expect(row).toContain("<ToggleRowContent")
    expect(toggleRow).toContain('import { SettingsToggle } from "./SettingsToggle"')
    expect(toggleRow).toContain("<SettingsToggle")
    expect(row).not.toMatch(/KNOB_ON_X|TRACK_OFF/)
  })

  it("leaves the toggle row's label column out of the tab order (one row, one stop)", () => {
    expect(row).toContain("<ToggleRowContent")
    expect(toggleRow).toContain("focusable={false}")
    expect(toggleRow).toContain("tabIndex: -1")
  })

  it("gets its focus ring from ListRow and the switch seam, not a second recipe", () => {
    expect(row).not.toContain("focusRingProps")
    expect(listRow.match(/\{\.\.\.focusRingProps\}/g) ?? []).toHaveLength(1)
    expect(toggleRow.match(/\{\.\.\.focusRingProps\}/g) ?? []).toHaveLength(1)
  })

  it("colours a destructive row with the danger role, never the brand accent", () => {
    expect(row).toContain('<RowIcon icon={icon} tone={destructive ? "danger" : "neutral"} />')
    expect(row).toContain("destructive={destructive}")
    expect(listRow).toContain("color={destructive ? t.colors.danger : undefined}")
    expect(row).not.toMatch(/t\.colors\.(action|brand)/)
  })

  it("hardcodes no hex, size scale or radius that a token already names", () => {
    expect(row).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(row).toContain("borderRadius: t.radius.md")
    expect(row).not.toMatch(/fontSize|letterSpacing|textTransform/)
  })

  it("drops the chevron for a destructive row and for an explicit `chevron={false}`", () => {
    expect(row).toContain("chevron={onPress ? (chevron ?? !destructive) : false}")
  })

  it("renders a read-only row (no onPress) as ListRow's plain View, never as a dead Pressable", () => {
    expect(row).toContain("onPress={onPress}")
    expect(listRow).toContain("if (!onPress) {")
  })
})

describe("SettingsSection", () => {
  it("is ONE grouped surface with hairline dividers between rows, inset past the icon column", () => {
    expect(row).toContain("marginLeft: LIST_DIVIDER_INSET")
    expect(row).toContain("height: StyleSheet.hairlineWidth")
    expect(row).toContain('index > 0 ? <View style={[styles.divider, dividerInset === "text" ? styles.dividerText : null]} /> : null')
  })

  it("starts the divider at the label edge when the rows carry no icon", () => {
    expect(row).toContain('dividerInset = "icon"')
    expect(row).toMatch(/dividerText: \{\s*marginLeft: t\.space\["4"\],/)
  })

  it("separates the group with a fill step on the grouped ground, not a border plus a shadow", () => {
    const card = /card: \{[\s\S]*?\}/.exec(row)?.[0] ?? ""
    expect(card).toContain("backgroundColor: t.colors.surface")
    expect(card).not.toMatch(/borderWidth|shadows/)
  })

  it("names the section with the shared sentence-case SectionHeader, not a tracked eyebrow", () => {
    expect(row).toContain('import { SectionHeader } from "./SectionHeader"')
    expect(row).toContain("<SectionHeader title={label}")
    expect(row).not.toMatch(/eyebrow|uppercase|letterSpacing/)
  })
})

describe("the settings row shares ONE rhythm with ListRow", () => {
  it("leads with the bare RowIcon in ListRow's 40pt slot", () => {
    expect(row).toContain("<RowIcon icon={icon}")
    expect(listRow).toMatch(/\n {2}leading: \{\s*width: LIST_LEADING,\s*height: LIST_LEADING,/)
  })

  it("takes the toggle row's padding and rhythm from the space scale", () => {
    expect(row).toContain('paddingHorizontal: t.space["4"]')
    expect(row).toContain('gap: t.space["3"]')
    expect(row).not.toMatch(/padding(Vertical|Horizontal): [0-9]/)
  })

  it("puts the row text on the same x as a ListRow's, 68 past the card edge", () => {
    expect(listRow).toContain('export const LIST_DIVIDER_INSET = space["4"] + LIST_LEADING + space["3"]')
    expect(row).toContain("marginLeft: LIST_DIVIDER_INSET")
  })
})

describe("the Account card's avatar row shares that rhythm", () => {
  const avatar = strip(read("../../bodies/settings/AvatarSettingRow.tsx"))

  it("wears the SAME 40pt leading slot, so the divider inset of 68 lands on its text", () => {
    expect(avatar).toContain("size={LIST_LEADING}")
    expect(avatar).toContain("width: LIST_LEADING")
    expect(avatar).toContain("height: LIST_LEADING")
    expect(avatar).not.toMatch(/const AVATAR_SIZE/)
  })

  it("takes its padding and gap off the space scale", () => {
    expect(avatar).toContain('const ROW_PAD_H = space["4"]')
    expect(avatar).toContain('const ROW_GAP = space["3"]')
    expect(avatar).toContain("paddingHorizontal: ROW_PAD_H")
    expect(avatar).toContain("gap: ROW_GAP")
    expect(avatar).not.toMatch(/padding(Vertical|Horizontal): [0-9]/)
  })

  it("clears the same touch-target floor from its own box", () => {
    expect(avatar).toContain("minHeight: SETTINGS_ROW_MIN_HEIGHT")
  })
})

describe("the outbound URLs are stated once", () => {
  it("is the ONE module both the About card and the Settings hub read them from", () => {
    const urls = strip(read("../externalUrls.ts"))
    expect(urls).toContain('export const DONATE_URL = "https://reachoutla.org/help"')
    expect(urls).toContain('export const WEB_ORIGIN = "https://civfix.org"')
    expect(urls).toContain("export const TERMS_URL = `${WEB_ORIGIN}/legal/terms`")
    expect(urls).toContain("export const PRIVACY_URL = `${WEB_ORIGIN}/legal/privacy`")
    expect(urls).toContain('SOURCE_REPO_URL, sourceLink } from "../helpers"')
    expect(urls).toContain("export { SOURCE_REPO_URL }")
    expect(strip(read("../../helpers/legal-source.ts"))).toContain(
      'export const SOURCE_REPO_URL = "https://github.com/civfix/civfix-app"',
    )
    expect(strip(read("../share.ts"))).not.toMatch(/= "https:\/\/civfix\.org"/)
    for (const rel of ["../BrandAboutCard.tsx", "../../bodies/SettingsBody.tsx"]) {
      const src = strip(read(rel))
      expect(src, rel).toMatch(/DONATE_URL/)
      expect(src, rel).not.toMatch(/"https:\/\/(reachoutla\.org|civfix\.org\/legal|github\.com)/)
    }
  })
})
