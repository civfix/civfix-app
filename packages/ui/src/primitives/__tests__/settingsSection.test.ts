import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const section = strip(read("../SettingsSection.tsx"))
const listRow = strip(read("../ListRow.tsx"))
const toggleRow = strip(read("../ToggleRowContent.tsx"))
const radio = strip(read("../RadioOptionRow.tsx"))

describe("one settings row: ListRow", () => {
  it("has no second settings row component", () => {
    expect(read("../index.ts")).not.toMatch(/SettingsRow\b/)
  })

  it("draws a setting with a body label, a text2 value at the trailing edge and a wrapping helper", () => {
    expect(listRow).toContain('variant={setting ? "body" : "headline"}')
    expect(listRow).toContain("color={setting ? t.colors.text2 : undefined}")
    expect(listRow).toContain("numberOfLines={setting ? undefined : 1}")
    expect(listRow).toContain("minHeight: SETTING_ROW_MIN_HEIGHT")
  })

  it("renders a switch through the shared toggle row, so the switch is the one stop", () => {
    expect(listRow).toContain("<ToggleRowContent")
    expect(toggleRow).toContain("<SettingsToggle")
    expect(toggleRow).toContain("focusable={false}")
  })

  it("draws the chevron only when asked and an outward arrow for a row that leaves the app", () => {
    expect(listRow).toMatch(/external \? \(\s*<Icon icon=\{iconMap\.ArrowUpRight\}/)
    expect(listRow).toContain(") : chevron ? (")
  })

  it("reports a failed save on the row itself, in danger, politely announced", () => {
    expect(listRow).toContain("color={subDanger ? t.colors.danger : undefined}")
    expect(listRow).toContain('accessibilityLiveRegion={subDanger ? "polite" : undefined}')
  })
})

describe("SettingsSection", () => {
  it("is ONE grouped surface with hairline dividers that start at the label edge by default", () => {
    expect(section).toContain('dividerInset = "text"')
    expect(section).toContain("height: StyleSheet.hairlineWidth")
    expect(section).toMatch(/divider: \{[\s\S]*?marginLeft: t\.space\["4"\],/)
    expect(section).toMatch(/dividerIcon: \{\s*marginLeft: LIST_DIVIDER_INSET,/)
  })

  it("separates the group with a fill step on the grouped ground, not a border plus a shadow", () => {
    const card = /card: \{[\s\S]*?\}/.exec(section)?.[0] ?? ""
    expect(card).toContain("backgroundColor: t.colors.surface")
    expect(card).not.toMatch(/borderWidth|shadows/)
  })

  it("names the group with the shared sentence-case SectionHeader and can carry a footnote under it", () => {
    expect(section).toContain("<SectionHeader title={label}")
    expect(section).not.toMatch(/eyebrow|uppercase|letterSpacing/)
    expect(section).toContain('<Text variant="footnote" style={styles.footer}>')
  })
})

describe("one single-choice row", () => {
  it("shares the setting row's geometry and marks the choice with a coral check (messaging's green for a chat), never a bolder label", () => {
    expect(radio).toContain("minHeight: SETTING_ROW_MIN_HEIGHT")
    expect(radio).toContain('paddingHorizontal: t.space["4"]')
    expect(radio).toContain('const mark = tone === "messaging" ? th.colors.messaging : th.colors.action')
    expect(radio).toContain('<Icon icon={iconMap.Check} size="md" color={mark} />')
    expect(radio).not.toContain("bodyBold")
  })

  it("answers a press with the same fill as every list row", () => {
    expect(radio).toMatch(/rowPressed: \{\s*backgroundColor: t\.colors\.fill,/)
    expect(radio).not.toContain("opacity")
  })
})

describe("the outbound URLs are stated once", () => {
  it("is the ONE module both the About card and the Settings hub read them from", () => {
    const urls = strip(read("../externalUrls.ts"))
    expect(urls).toContain('export const DONATE_URL = "https://reachoutla.org/help"')
    expect(urls).toContain("export const TERMS_URL = `${WEB_ORIGIN}/legal/terms`")
    for (const rel of ["../BrandAboutCard.tsx", "../../bodies/SettingsBody.tsx"]) {
      const src = strip(read(rel))
      expect(src, rel).toMatch(/DONATE_URL/)
      expect(src, rel).not.toMatch(/"https:\/\/(reachoutla\.org|civfix\.org\/legal|github\.com)/)
    }
  })
})
