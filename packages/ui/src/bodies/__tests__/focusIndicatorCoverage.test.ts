import { readdirSync, readFileSync, statSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const SRC = fileURLToPath(new URL("../../", import.meta.url))
const read = (rel: string) => readFileSync(join(SRC, rel), "utf8")
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")

function tsxFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name)
    if (statSync(abs).isDirectory()) {
      if (name !== "__tests__" && name !== "__snapshots__") tsxFiles(abs, out)
    } else if (name.endsWith(".tsx")) {
      out.push(abs.slice(SRC.length))
    }
  }
  return out
}

const RESET_DEFINITION_SITES = new Set(["primitives/ModalCardSheet.tsx"])

/**
 * Frameless writing surfaces: the post composer's body is the screen's only field, autofocused, with no
 * box to ring, so its insertion caret is the focus indicator (as in every compose screen of the kind).
 */
const CARET_ONLY_FIELDS = new Set(["bodies/postComposer/ComposerMessageField.tsx"])

const fieldFiles = tsxFiles(SRC)
  .filter((rel) => !RESET_DEFINITION_SITES.has(rel) && !CARET_ONLY_FIELDS.has(rel))
  .filter((rel) => /webInputReset/.test(strip(read(rel))))

describe("a field that strips the UA focus ring must draw one of its own", () => {
  it("finds the field files by their reset, not by a hand-kept list", () => {
    expect(fieldFiles.length).toBeGreaterThanOrEqual(18)
  })

  it.each(fieldFiles)("%s reports focus to a focus STATE", (rel) => {
    const src = strip(read(rel))
    expect(src).toMatch(/onFocus=/)
    expect(src).toMatch(/onBlur=/)
  })

  it.each(fieldFiles)("%s owns a focused STYLE for that state", (rel) => {
    const src = strip(read(rel))
    expect(src).toMatch(/Focused|WEB_FIELD_RING/)
  })
})

describe("the focused-field recipe is ONE recipe", () => {
  const HOUSE = /boxShadow: shadowTokensFor\(t\.scheme\)\.ring, borderColor: (?:theme|t)\.colors\.action/

  it("webAffordances holds the action-ink border + the ring token, once", () => {
    const src = strip(read("theme/webAffordances.ts"))
    expect(src).toContain("export function inputFocusedStyle(")
    expect(src.match(new RegExp(HOUSE.source, "g")) ?? []).toHaveLength(1)
  })

  it("no field re-states the recipe", () => {
    const restated = tsxFiles(SRC)
      .concat(["bodies/search/searchStyles.ts", "bodies/conversation/composerStyles.ts"])
      .filter((rel) => HOUSE.test(strip(read(rel))))
    expect(restated).toEqual([])
  })

  it.each([
    ["bodies/AddressSearch.tsx", "fieldFocused"],
    ["bodies/search/searchStyles.ts", "fieldFocused"],
    ["primitives/ListSearchField.tsx", "searchFieldFocused"],
    ["bodies/MemberPicker.tsx", "searchWrapFocused"],
    ["primitives/BringInput.tsx", "inputRowFocused"],
    ["bodies/thread/ReplyComposer.tsx", "inputFocused"],
  ])("%s's %s takes the shared recipe", (rel, name) => {
    const src = strip(read(rel))
    expect(src).toMatch(new RegExp(`\\b${name}: inputFocusedStyle\\(t\\),`))
    expect(src).toMatch(/import \{[^}]*\binputFocusedStyle\b[^}]*\} from "[./]+\/theme"/)
  })

  it.each([
    "bodies/EventsBody.tsx",
    "bodies/SocialBody.tsx",
    "bodies/ReportsBody.tsx",
    "bodies/MessagingListBody.tsx",
    "bodies/ConnectionsBody.tsx",
  ])("%s draws its list search through ListSearchField rather than re-stating the recipe", (rel) => {
    const src = strip(read(rel))
    expect(src).toContain("<ListSearchField")
    expect(src).not.toContain("webInputReset")
  })

  it("the dialogs with their own inputs take the shared style rather than re-stating it", () => {
    for (const rel of ["primitives/ReportContentSheet.tsx", "primitives/PollCreateSheet.tsx"]) {
      expect(strip(read(rel))).toContain("inputFocusedStyle(th)")
    }
  })

  // The hosting redesign (00587813, 8afcbf94) moved these onto the shared TextField: the focus state lives
  // inside the field and unmounts with it, so the sheet holds no focus flag that could outlive a close.
  it.each([
    "primitives/CancelEventSheet.tsx",
    "primitives/RequestResourcesSheet.tsx",
    "bodies/host/HostWalkupSheet.tsx",
  ])("%s draws its field through TextField and keeps no focus flag of its own", (rel) => {
    const src = strip(read(rel))
    expect(src).toContain("<TextField")
    expect(src).not.toContain("webInputReset")
    expect(src).not.toMatch(/\bsetFocused\b/)
  })

  it("TextField reports focus and blur to its own focused style", () => {
    const src = strip(read("primitives/TextField.tsx"))
    expect(src).toMatch(/onFocus=\{\(e\) => \{\s*setFocused\(true\)/)
    expect(src).toMatch(/onBlur=\{\(e\) => \{\s*setFocused\(false\)/)
    expect(src).toContain("focused ? styles.fieldFocused : null")
  })

  it.each([
    ["primitives/ReportContentSheet.tsx", /useResetOnOpen\(visible, \(\) => \{[^}]*setFocused\(false\)/],
    ["primitives/PollCreateSheet.tsx", /useResetOnOpen\(visible, \(\) => \{[^}]*setFocusedField\(null\)/],
    ["bodies/host/useInviteForm.ts", /const onClosed = useCallback\(\(\) => \{[^}]*setIdentifierFocused\(false\)/],
  ])("%s clears its focused field on reset, since a field unmounted while focused never reports its blur", (rel, reset) => {
    expect(strip(read(rel))).toMatch(reset)
  })

  it.each(["bodies/host/HostTeamInviteSheet.tsx", "bodies/host/dashboard/OrgInviteSheet.tsx"])(
    "%s resets through the shared invite form, which clears the focused field",
    (rel) => {
      const src = strip(read(rel))
      expect(src).toContain("useInviteForm")
      expect(src).toContain("onClosed={form.onClosed}")
    },
  )

  it("the slot card's BORDERLESS fields take the house ring's own constants", () => {
    const src = strip(read("bodies/SlotEditor.tsx"))
    expect(src).toMatch(/outlineWidth: FOCUS_RING_WIDTH/)
    expect(src).toMatch(/outlineColor: FOCUS_RING_COLOR/)
    expect(src).toMatch(/outlineOffset: FOCUS_RING_OFFSET/)
  })

  it("every tab stop the slot board added carries the ring, and the disclosure announces its state", () => {
    // The disclosure carries the ring itself; the sign-up button, each person row and the overflow link are
    // the shared Button, PersonRow and TextLink, which carry their own.
    const src = strip(read("bodies/EventSlotRow.tsx"))
    expect(src).toContain("{...focusRingProps}")
    expect(src).toContain("<Button")
    expect(src).toContain("<PersonRow")
    expect(src).toContain("accessibilityState={{ expanded }}")
    expect(src).toContain('accessibilityHint={t(expanded ? "row.collapse_hint" : "row.expand_hint")}')
  })
})

describe("the ring traces the control, not the hit target", () => {
  it("RsvpPill's 44pt target carries the capsule's radius", () => {
    const src = strip(read("primitives/RsvpPill.tsx"))
    expect(/target: \{[\s\S]*?borderRadius: t\.radius\.pill/.test(src)).toBe(true)
  })

  it("the change-photo control is a shared Button, so its ring is the button's own", () => {
    const view = strip(read("bodies/ProfileView.tsx"))
    expect(view).not.toContain("avatarWrap")
    const page = strip(read("bodies/SettingsAccountBody.tsx"))
    expect(page).toMatch(/<Button\s+variant="secondary"\s+size="compact"\s+label=\{avatarState === "uploading"/)
  })

  it("the events list draws rows, whose ring is the row's own", () => {
    const src = strip(read("bodies/EventRow.tsx"))
    expect(src).toContain("{...focusRingProps}")
    expect(strip(read("bodies/EventsBody.tsx"))).not.toContain("CARD_RING_INSET")
  })
})
