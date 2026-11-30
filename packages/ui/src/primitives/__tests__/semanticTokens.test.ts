import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const NEW_SURFACES = [
  "../SectionCard.tsx",
  "../SegmentedControl.tsx",
  "../FilterChip.tsx",
  "../StatTile.tsx",
  "../HeroStat.tsx",
  "../Meter.tsx",
  "../TrendSparkline.tsx",
  "../trendSparklineModel.ts",
  "../meterModel.ts",
  "../statTileModel.ts",
  "../../bodies/host/PhaseHeader.tsx",
  "../../bodies/host/HostSkeletons.tsx",
]

describe("the new host surfaces are token-only", () => {
  it.each(NEW_SURFACES)("hardcodes no colour in %s", (rel) => {
    expect(strip(read(rel))).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
  })

  it.each(NEW_SURFACES)("reads the scheme at render time in %s, never the static theme", (rel) => {
    const src = strip(read(rel))
    expect(src).not.toMatch(/import \{[^}]*\b(theme|colors|glass|shadows)\b[^}]*\} from "(\.\.\/)+theme"/)
  })
})

describe("the one Button", () => {
  const button = strip(read("../Button.tsx"))

  it("fills the primary with the coral action role and labels it with the CTA ink, never a raw brand value", () => {
    expect(button).toContain("return { fill: t.colors.action, label: t.colors.onCta }")
    expect(button).not.toMatch(/t\.colors\.brand/)
  })

  it("draws no shadow: elevation is not how a button says it is primary", () => {
    expect(button).not.toMatch(/t\.shadows\./)
  })

  it("carries a destructive variant filled with the danger role", () => {
    expect(button).toContain('export type ButtonVariant = "primary" | "secondary" | "tertiary" | "destructive"')
    expect(button).toContain("return { fill: t.colors.danger, label: t.colors.onDanger }")
  })

  it("draws disabled with the fill and the tertiary ink, not opacity alone", () => {
    expect(button).toContain("const quietFill = grouped ? t.colors.surface : t.colors.fill")
    expect(button).toContain('const fill = variant === "tertiary" ? undefined : variant === "secondary" ? t.colors.surface : quietFill')
    expect(button).toContain("return { fill, label: t.colors.text3 }")
  })

  it("draws the secondary as main's white pill with a strong outline", () => {
    expect(button).toContain('case "secondary":\n      return { fill: t.colors.surface, label: t.colors.text }')
    expect(button).toMatch(/outlined: \{\s*borderWidth: 1\.5,\s*borderColor: t\.colors\.outline,/)
  })
})

describe("destructive affordances read as danger, not as the brand accent", () => {
  it("colours a destructive menu item with the danger ink", () => {
    const menu = strip(read("../PopoverMenu.tsx"))
    expect(menu).toContain("th.colors.danger")
    expect(menu).not.toContain('th.colors.bloom["600"]')
  })

  it("colours a destructive message context-menu action with the same danger ink", () => {
    const menu = strip(read("../MessageContextMenu.tsx"))
    expect(menu).toContain("action.destructive ? th.colors.danger : th.colors.text")
    expect(menu).not.toContain('th.colors.bloom["600"]')
  })

  it("keeps a network error neutral instead of coral", () => {
    const notice = strip(read("../../bodies/FeedNotice.tsx"))
    expect(notice).toContain("color={t.colors.text2}")
    expect(notice).not.toMatch(/t\.colors\.brand\.bloom/)
  })
})

describe("selection is neutral", () => {
  it("fills a selected chip with the selection role, never the accent", () => {
    const chip = strip(read("../FilterChip.tsx"))
    expect(chip).toContain("backgroundColor: t.colors.selected")
    expect(chip).toContain("color: t.colors.onSelected")
    expect(chip).not.toMatch(/t\.colors\.(brand\.bloom|accent\b|action\b)/)
  })

  it("marks the selected segment as a raised surface pill with the text ink, never the accent", () => {
    const segmented = strip(read("../SegmentedControl.tsx"))
    expect(segmented).toContain("segmentOn: {\n    backgroundColor: t.colors.surface,\n    ...t.shadows.raised,")
    expect(segmented).toContain("segmentTextOn: {\n    color: t.colors.text,")
    expect(segmented).toContain("borderRadius: t.radius.pill")
    expect(segmented).not.toMatch(/t\.colors\.(brand\.bloom|accent\b)/)
  })

  it("lets a segmented picker go busy the way every other control does", () => {
    const segmented = strip(read("../SegmentedControl.tsx"))
    expect(segmented).toContain("disabled?: boolean")
    expect(segmented).toContain("disabled = false,")
    expect(segmented).toContain("disabled={disabled}")
    expect(segmented).toContain("accessibilityState={{ checked: on, disabled }}")
    expect(segmented).toContain("webCursor(disabled)")
    expect(segmented).toContain("!on && !disabled && webHover(state)")
    expect(segmented).toContain("!on && state.pressed && !disabled")
    expect(segmented).toContain("disabled ? styles.segmentTextDisabled : null")
    expect(segmented).toContain("segmentTextDisabled: {\n    color: t.colors.text3,")
  })

  it("keeps the invite identifier gated on its in-flight request", () => {
    // The Handle/Email segmented switch is gone: one field tells the kinds apart as it is typed, so the
    // busy gate moved from the segment to the field itself.
    const fields = strip(read("../../bodies/host/InviteIdentifierFields.tsx"))
    expect(fields).not.toContain("<SegmentedControl")
    const control = fields.slice(fields.indexOf("<TextField"))
    expect(control.slice(0, control.indexOf("/>")), "the identifier field lost its busy gate").toContain(
      "editable={!disabled}",
    )
    const sites = [
      "../../bodies/host/HostTeamInviteSheet.tsx",
      "../../bodies/host/dashboard/OrgInviteSheet.tsx",
    ]
    for (const rel of sites) {
      const src = strip(read(rel))
      const fieldsUse = src.slice(src.indexOf("<InviteIdentifierFields"))
      expect(fieldsUse.slice(0, fieldsUse.indexOf("/>")), `${rel} lost its busy gate`).toContain(
        "disabled={invite.isPending}",
      )
    }
  })
})

describe("the chart wears the chart tokens only", () => {
  it("paints the sparkline with the text and outline roles and nothing else", () => {
    const spark = strip(read("../TrendSparkline.tsx"))
    expect(spark).toContain("t.colors.text")
    expect(spark).toContain("t.colors.outline")
    expect(spark).not.toMatch(/t\.colors\.(brand\.moss|moss\[)/)
  })

  it("runs the meter track on the fill and escalates to the warning role", () => {
    const meter = strip(read("../Meter.tsx"))
    expect(meter).toContain("backgroundColor: t.colors.fill")
    expect(meter).toContain("backgroundColor: t.colors.text")
    expect(meter).toContain("backgroundColor: t.colors.warning")
    expect(meter).toContain('accessibilityRole="progressbar"')
    expect(meter).toContain("accessibilityValue={{ min: 0, max, now: value }}")
  })

  it("gates the meter animation on the reduced-motion setting", () => {
    const meter = strip(read("../Meter.tsx"))
    expect(meter).toContain("useReducedMotion")
    expect(meter).toContain("if (reducedMotion)")
  })
})

describe("the phase dot is the only phase colour", () => {
  const header = strip(read("../../bodies/host/PhaseHeader.tsx"))

  it("maps every phase to a role token", () => {
    expect(header).toContain("t.colors.success")
    expect(header).toContain("t.colors.text2")
    expect(header).toContain("t.colors.danger")
    expect(header).toContain("t.colors.text3")
  })

  it("renders at most one primary button, and never a second coral fill", () => {
    const primaries = (header.match(/<Button\b(?![^>]*variant=)/g) ?? []).length
    expect(primaries).toBe(1)
    expect(header).not.toMatch(/variant="(primary|destructive)"/)
  })

  it("holds the live pulse still under reduced motion", () => {
    expect(header).toContain("useReducedMotion")
    expect(header).toContain("reducedMotion !== false")
  })
})

describe("main's palette roles the restore brought back", () => {
  it("draws the other person's chat bubble as a card with a hairline edge", () => {
    const bubbles = strip(read("../../bodies/conversation/bubbleStyles.ts"))
    expect(bubbles).toMatch(
      /bubbleTheirs: \{\s*backgroundColor: t\.colors\.surface,\s*borderWidth: StyleSheet\.hairlineWidth,\s*borderColor: t\.colors\.separator,/,
    )
  })

  it("wears messaging's green to join a chat, pick its members or a share's recipients, and choose who sees it", () => {
    const composer = strip(read("../../bodies/conversation/ConversationComposer.tsx"))
    const convo = strip(read("../../bodies/ConversationBody.tsx"))
    expect(composer).toMatch(/label=\{t\("channel\.join"\)\} size="compact" variant="secondary" success/)
    expect(convo).toMatch(/label=\{t\("join\.action"\)\} size="compact" variant="secondary" success/)
    const box = strip(read("../CheckboxBox.tsx"))
    expect(box).toMatch(/boxCheckedMessaging: \{\s*backgroundColor: t\.colors\.messaging,/)
    const picker = strip(read("../../bodies/MemberPicker.tsx"))
    expect(picker).toContain('tone = "messaging",')
    expect(strip(read("../../share/SharePostSheet.web.tsx"))).not.toContain('tone="action"')
    const people = strip(read("../../share/SharePeople.tsx"))
    expect(people).toContain('selectTone="messaging"')
    expect(people).toMatch(/badge: \{[\s\S]*?backgroundColor: t\.colors\.messaging,/)
    for (const rel of ["../../bodies/NewChannelBody.tsx", "../../bodies/GroupInfoBody.tsx"]) {
      expect(strip(read(rel)), rel).toContain('tone="messaging"')
    }
  })

  it("puts the owner's Mark as resolved in the success green, and Reopen back in the text ink", () => {
    const actions = strip(read("../../bodies/reportDetail/ReportActions.tsx"))
    expect(actions).toContain("success={!isResolved}")
  })
})
