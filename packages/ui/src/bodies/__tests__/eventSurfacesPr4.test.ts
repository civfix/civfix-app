import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { slotGroupHeaderA11yLabel } from "../rosterSlotGroups"
import { MIN_TOUCH_TARGET } from "../../theme/touchTarget"

// These bodies import react-native, which this package's node vitest cannot load, so the exact props
// are pinned by reading the source (the house pattern, see focusRing.test.ts).
const code = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")

const eventsBody = code("../EventsBody.tsx")
const slotsBlock = code("../EventSlotsBlock.tsx")
const slotRow = code("../EventSlotRow.tsx")
const slotEditor = code("../SlotEditor.tsx")
const slotWindow = code("../SlotWindowPicker.tsx")
const timezoneField = code("../TimezoneField.tsx")
const detail = code("../EventDetailBody.tsx")
const form = code("../CleanupForm.tsx")
const fieldRow = code("../DateTimeFieldRow.tsx")
const webPicker = code("../InlineDateTimePicker.web.tsx")
const hoursBlock = code("../EventHoursBlock.tsx")
const hoursEditor = code("../LogHoursEditor.tsx")
const listSearchField = code("../../primitives/ListSearchField.tsx")
const choiceField = code("../../primitives/ChoiceField.tsx")
const radioRow = code("../../primitives/RadioOptionRow.tsx")
const button = code("../../primitives/Button.tsx")

const pressableWith = (src: string, anchor: string) => {
  const at = src.indexOf(anchor)
  expect(at, `${anchor} is gone - re-scope the guard, do not delete it`).toBeGreaterThan(-1)
  const open = src.lastIndexOf("<Pressable", at)
  expect(open, `no <Pressable opens before ${anchor}`).toBeGreaterThan(-1)
  expect(src.slice(open, at), `${anchor} is not inside the nearest Pressable`).not.toContain("</Pressable>")
  const close = src.indexOf("</Pressable>", at)
  expect(close).toBeGreaterThan(at)
  return src.slice(open, close)
}

describe("the events list", () => {
  it("re-renders its section headers when the theme's styles change", () => {
    expect(eventsBody).toMatch(/\[metersFrom, styles\],\s*\)/)
  })

  it("draws every event with the one event row and carries no join control (joining happens on the event page)", () => {
    expect(eventsBody).toContain("<EventRowView")
    expect(eventsBody).not.toContain("RsvpPill")
    expect(eventsBody).not.toContain("useJoinCleanup")
  })

  it("makes the search clear a 44pt box around its 22pt disc, since rn-web drops hitSlop", () => {
    expect(eventsBody).toContain('clearA11yLabel={t("search.clear_a11y")}')
    expect(eventsBody).not.toContain('clearTarget="slop"')
    expect(listSearchField).toContain('clearTarget = "box"')
    const clear = pressableWith(listSearchField, "accessibilityLabel={clearA11yLabel}")
    expect(clear).not.toContain("hitSlop")
    expect(clear).toContain("style={styles.clearTarget}")
    expect(listSearchField).toMatch(/clearTarget: \{\s*width: MIN_TOUCH_TARGET,\s*height: MIN_TOUCH_TARGET,/)
  })

  it("keeps the date chip's month legible", () => {
    expect(code("../EventRow.tsx")).toMatch(/<DateTile day=\{day\} month=\{month\} \/>/)
    const mark = code("../../primitives/DateBadge.tsx")
    expect(mark).toContain('<Text variant="captionStrong" numberOfLines={1} style={styles.month}>')
    expect(mark).toContain('<Text variant="title2" numberOfLines={1} numeric style={styles.day}>')
    expect(mark).not.toMatch(/fontSize:/)
  })
})

describe("the slot board", () => {
  it("refuses a second claim from the same frame with a ref, not only the render-time busy flag", () => {
    expect(slotsBlock).toContain("if (boardBusy) return")
    expect(slotsBlock).toMatch(/if \(inFlight\.current\) return\s*inFlight\.current = true/)
    expect(slotsBlock.match(/onSettled: settle,/g) ?? []).toHaveLength(2)
  })

  it("names the board with the shared section header", () => {
    expect(slotsBlock).toMatch(/<SectionHeader\s+title=\{t\("block\.heading"\)\}/)
  })

  it("builds each spoken label from ONE key, so every locale owns its order and punctuation", () => {
    expect(slotRow).toContain(
      't("row.window_count_a11y", { title: slot.title, range, count: slot.claimed })',
    )
    expect(slotRow).toContain(
      't("row.faces_names_more", { names: previewNames, count: previewOverflow })',
    )
    for (const src of [slotsBlock, slotRow]) {
      expect(src).not.toMatch(/`\$\{t\("row\.window_a11y"/)
      expect(src).not.toMatch(/`\$\{previewNames\} \$\{t\(/)
    }
  })
})

describe("the slot editor", () => {
  it("asks for whole numbers with the integer keypad", () => {
    expect(slotEditor).toContain('keyboardType="number-pad"')
    expect(slotEditor).not.toContain("decimal-pad")
  })

  it("gives the stepper and remove controls a 44pt box around their small discs", () => {
    expect(slotEditor).toMatch(/discTarget: \{\s*width: MIN_TOUCH_TARGET,\s*height: MIN_TOUCH_TARGET,/)
    expect(slotEditor.match(/styles\.discTarget,/g) ?? []).toHaveLength(3)
    expect(slotEditor).not.toContain("hitSlop={4}")
    expect(slotEditor).not.toContain("hitSlop={6}")
  })

  it("stacks the chevrons as two 44pt-wide halves that only spend slop on their outer edge", () => {
    expect(slotEditor).toMatch(/reorderBtn: \{\s*width: MIN_TOUCH_TARGET,\s*height: MIN_TOUCH_TARGET \/ 2,/)
    expect(slotEditor).toContain("const MOVE_UP_HIT_SLOP = { top: MIN_TOUCH_TARGET / 4 }")
    expect(slotEditor).toContain("const MOVE_DOWN_HIT_SLOP = { bottom: MIN_TOUCH_TARGET / 4 }")
  })

  it("announces a card's validation error when it appears", () => {
    expect(slotEditor).toMatch(
      /<Text(?: variant="\w+")? style=\{styles\.errorLine\} accessibilityRole="alert" accessibilityLiveRegion="polite">/,
    )
  })

  it("drops a refused-pick error once the host moves the event window", () => {
    expect(slotWindow).toContain("const windowKey = `${eventStart.getTime()}|${eventEnd.getTime()}`")
    expect(slotWindow).toContain("const invalidEdge = refused?.windowKey === windowKey ? refused.edge : null")
  })
})

describe("the date and time rows", () => {
  it("announce a field error when it appears", () => {
    expect(fieldRow).toMatch(
      /<Text\b[^>]*style=\{styles\.errorText\}[^>]*accessibilityRole="alert"[^>]*accessibilityLiveRegion="polite"[^>]*>\s*\{error\}/,
    )
  })

  it("never let showPicker's activation error escape the press handler on web", () => {
    expect(webPicker).toMatch(/try \{\s*input\.showPicker\?\.\(\)\s*\} catch \{/)
  })
})

describe("the time zone field", () => {
  it("refreshes a zone's name per day, so a DST change reads PDT rather than a cached PST", () => {
    expect(timezoneField).toContain("const displayNames = makeZoneDisplayNameCache()")
  })

  it("exposes the change toggle as a disclosure and the zones as radios", () => {
    expect(timezoneField).toContain("accessibilityState={{ expanded: open }}")
    // The zones are now the shared RadioOptionRow inside a radiogroup; the radio semantics live in the row.
    expect(timezoneField).toContain('<View style={styles.box} accessibilityRole="radiogroup">')
    expect(timezoneField).toContain("<RadioOptionRow")
    expect(timezoneField).not.toContain("accessibilityState={{ selected }}")
    expect(radioRow).toContain('accessibilityRole="radio"')
    expect(radioRow).toContain("accessibilityState={{ checked: selected, busy: pending, disabled }}")
  })
})

describe("the event form", () => {
  it("marks the event-type choice with radio semantics", () => {
    // The redesign draws the event type as a ChoiceField list rather than a hand-rolled segment.
    expect(form).toMatch(/<ChoiceField label=\{t\("field\.eventType"\)\}/)
    expect(form).not.toContain("accessibilityState={{ selected: active }}")
    expect(choiceField).toContain('accessibilityRole="radiogroup"')
    expect(choiceField).toContain("<RadioOptionRow")
  })

  it("gives the compact meeting-point field a 44pt target without slop", () => {
    // The separate reset control is gone: the one field box opens the map pick, labelled Pick or Move.
    expect(form).not.toContain('tMap("actions.reset")')
    const field = pressableWith(form, 'accessibilityLabel={tMap("pickStep.openA11y")}')
    expect(field).not.toContain("hitSlop")
    expect(field).toContain("styles.compactLocBtn,")
    const minHeight = Number(form.match(/compactLocBtn: \{[^}]*minHeight: (\d+),/)?.[1])
    expect(minHeight).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET)
  })
})

describe("the event detail", () => {
  it("names every section with the shared header under the level-2 event title, and nests What to bring", () => {
    for (const key of ['t("about.heading")', 't("host.heading")', 't("linked_reports.heading"']) {
      expect(detail, key).toContain(`<SectionHeader title={${key}`)
    }
    const at = detail.indexOf('t("bring.heading")')
    const tag = detail.slice(detail.lastIndexOf("<Text", at), at)
    expect(tag).toContain('accessibilityRole="header" {...headingLevel(3)}')
  })

  it("hides the decorative cover from assistive tech", () => {
    const hero = detail.match(/function EventHero\([\s\S]*?\n\}/)?.[0] ?? ""
    expect(hero).toContain("aria-hidden")
    expect(hero).toContain('importantForAccessibility="no-hide-descendants"')
    expect(hero).toContain("accessibilityElementsHidden")
  })

  it("puts the viewer's own actions in one row of buttons, not four bordered groups", () => {
    expect(detail).not.toContain("EventActionRow")
    expect(detail.match(/<View style=\{styles\.actions\}>/g) ?? []).toHaveLength(1)
  })
})

describe("the hours controls", () => {
  it("meet the 44pt floor in the box itself", () => {
    // The editor's actions are the shared Button at its regular size, whose box clears the floor.
    expect(hoursEditor).toContain("<Button")
    expect(hoursEditor).not.toContain('size="compact"')
    expect(hoursEditor).not.toContain("hitSlop")
    const regular = Number(button.match(/BUTTON_HEIGHT[^=]*= \{ regular: (\d+),/)?.[1])
    expect(regular).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET)
    // The summary's edit is the shared compact Button, so its target is the primitive's, not a bespoke slop.
    const at = hoursBlock.indexOf('accessibilityLabel={t("log_hours.summary_edit_a11y")}')
    expect(at).toBeGreaterThan(-1)
    const edit = hoursBlock.slice(hoursBlock.lastIndexOf("<Button", at), hoursBlock.indexOf("/>", at))
    expect(edit).toContain("<Button")
    expect(edit).not.toContain("hitSlop")
    expect(button).toContain("const COMPACT_HIT_SLOP = hitSlopToTarget(BUTTON_HEIGHT.compact)")
  })
})

describe("slotGroupHeaderA11yLabel", () => {
  const t = (key: string, options: Record<string, unknown>) => `${key}|${JSON.stringify(options)}`
  const base = { title: "Setup", range: "9:00 - 11:00 AM" }

  it("speaks the count a timed header's badge shows", () => {
    expect(slotGroupHeaderA11yLabel(t, { ...base, claimed: 3, capacity: 5 })).toBe(
      `roster.window_capacity_a11y|${JSON.stringify({ ...base, count: 3, capacity: 5 })}`,
    )
    expect(slotGroupHeaderA11yLabel(t, { ...base, claimed: 3, capacity: null })).toBe(
      `roster.window_count_a11y|${JSON.stringify({ ...base, count: 3 })}`,
    )
  })

  it("keeps the plain window label without a badge, and no label at all for an untimed header", () => {
    expect(slotGroupHeaderA11yLabel(t, { ...base, claimed: null, capacity: null })).toBe(
      `roster.window_a11y|${JSON.stringify(base)}`,
    )
    expect(slotGroupHeaderA11yLabel(t, { title: "Setup", range: null, claimed: 3, capacity: 5 })).toBeNull()
  })

  it("is what the header renders", () => {
    const header = code("../SlotGroupHeader.tsx")
    expect(header).toContain("slotGroupHeaderA11yLabel(t, { title, range, claimed, capacity })")
    expect(header).not.toContain('t("roster.window_a11y"')
  })
})
