import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { sliceBetween } from "../../../__tests__/sourceGuards"

const code = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
const read = (rel: string): string => code(readFileSync(new URL(rel, import.meta.url), "utf8"))

const announce = read("../HostAnnounceBody.tsx")
const manage = read("../OrgManageBody.tsx")
const roster = read("../RosterCheckinList.tsx")
const consent = read("../registration/ConsentChecks.tsx")
const questions = read("../registration/RegistrationQuestions.tsx")
const radioRow = read("../../../primitives/RadioOptionRow.tsx")
const shiftRow = read("../ShiftRow.tsx")
const signups = read("../analytics/SignupsSection.tsx")
const analytics = read("../analytics/FunnelSection.tsx")

// The audience list became the shared ChoiceField (a811602a), whose rows are RadioOptionRow.
describe("the audience picker's radios", () => {
  it("announce checked, like every other radio in the package", () => {
    expect(announce).toContain("<ChoiceField")
    expect(announce).toContain("disabled={create.isPending}")
    expect(radioRow).toContain('accessibilityRole="radio"')
    expect(radioRow).toContain("accessibilityState={{ checked: selected, busy: pending, disabled }}")
    expect(radioRow).not.toMatch(/accessibilityState=\{\{ selected\b/)
  })
})

describe("small controls reach 44 px on native and at least 24 px on web", () => {
  it("OrgManageBody's Remove logo is the shared tertiary Button, which carries the 44pt target itself", () => {
    expect(manage).toMatch(/<Button\s+variant="tertiary"\s+danger\s+size="compact"\s+label=\{t\("manage\.logo_remove"\)\}/)
  })

  it("HostAnnounceBody's Preview and Edit toggles are the shared compact tertiary Button, which carries the target", () => {
    expect(announce).toMatch(/<Button\s+variant="tertiary"\s+size="compact"\s+edge="start"\s+label=\{t\("announce\.preview"\)\}/)
    expect(announce).toMatch(/<Button\s+variant="tertiary"\s+size="compact"\s+edge="end"\s+label=\{t\("announce\.edit"\)\}/)
    expect(announce).not.toContain("TOGGLE_MIN_HEIGHT")
  })

  it("draws the roster's Check in as the shared compact Button on the shared person row", () => {
    expect(roster).toMatch(/<PersonRow\b/)
    expect(roster).toMatch(/<Button\b[\s\S]{0,200}label=\{t\("roster\.check_in"\)\}[\s\S]{0,200}size="compact"/)
    expect(roster).not.toContain("CHECK_IN_MIN_HEIGHT")
  })

  it("drops the padding-only sizing the toggle and ghost button had", () => {
    expect(announce).not.toMatch(/toggle: \{\n\s+paddingVertical: 4,/)
    expect(manage).not.toMatch(/ghost: \{\n\s+paddingVertical: 6,/)
  })
})

describe("the terms consent row", () => {
  const row = sliceBetween(consent, "function Row(", "export function ConsentChecks(")

  it("keeps the checkbox label as plain text, with no link nested inside the checkbox", () => {
    const pressable = sliceBetween(row, "<Pressable", "</Pressable>")
    expect(pressable).toContain("{children}")
    expect(pressable).not.toContain("{after}")
    expect(row).toMatch(/<\/Pressable>\s*\{after\}/)
  })

  it("puts Terms and Privacy Policy in focusable links that finish the sentence beside it", () => {
    expect(consent).toContain('<TextLink variant="body" onPress={() => openLegal(TERMS_URL)}>')
    expect(consent).toContain('<TextLink variant="body" onPress={() => openLegal(PRIVACY_URL)}>')
  })
})

describe("registration questions", () => {
  it("say required in the label a screen reader reads", () => {
    expect(questions).toContain('t("questions.required_a11y", { prompt: question.prompt })')
    expect(questions).not.toContain("accessibilityLabel={question.prompt}")
    expect(questions).not.toContain("a11yLabel={question.prompt}")
  })

  it("label the multi-select options as one group, as the single-select radiogroup is", () => {
    expect(questions).toContain('<View style={styles.options} role="group" accessibilityLabel={promptA11y}>')
  })
})

// The ticket-type bar left with the insight panels (00587813); the capacity meters that remain are the
// shift rows and the analytics sign-ups line, held to the same rule.
describe("the capacity meters", () => {
  it.each([
    ["ShiftRow", shiftRow, 'accessibilityLabel={t("shifts.row_a11y", {'],
    ["SignupsSection", signups, 'accessibilityLabel={t("page.capacity_line", { signups, capacity })}'],
  ])("%s reads a localized sentence with formatted numbers", (_name, src, label) => {
    expect(src).toContain("<Meter")
    expect(src).toContain(label)
    expect(src).not.toMatch(/accessibilityLabel=\{`/)
  })
})

describe("the analytics funnel", () => {
  it("labels a group rather than a plain view no platform announces", () => {
    expect(analytics).toContain('<View style={styles.block} role="group" accessibilityLabel={t("funnel.a11y")}>')
  })
})
