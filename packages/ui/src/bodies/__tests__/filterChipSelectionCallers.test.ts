/**
 * FilterChip defaults to radio semantics. The announce slot picker is a MULTI-select
 * and names its role; the slot editor's split-count and suggest-general actions are no longer chips.
 * These bodies import react-native, which the node test environment cannot load, so the guard is scoped
 * to the exact chip element.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8")

function chipWith(source: string, marker: string): string {
  const at = source.indexOf(marker)
  expect(at, `${marker} is gone - re-scope the guard`).toBeGreaterThan(-1)
  const start = source.lastIndexOf("<FilterChip", at)
  expect(start, `no <FilterChip opens before ${marker}`).toBeGreaterThan(-1)
  expect(source.slice(start, at), `${marker} is not inside the nearest FilterChip`).not.toContain("/>")
  const end = source.indexOf("/>", at)
  expect(end).toBeGreaterThan(at)
  return source.slice(start, end)
}

describe("FilterChip callers declare their selection semantics", () => {
  it("announce slot picker is a multi-select", () => {
    const chip = chipWith(read("../host/HostAnnounceBody.tsx"), "onPress={() => toggleSlot(slot.id)}")
    expect(chip).toContain('selection="multiple"')
  })

  it("slot editor split-count and suggest-general controls are actions", () => {
    // The redesign took them off FilterChip altogether: suggest-general is a tertiary Button and the
    // split counts are menu items, so neither can read as a radio choice.
    const editor = read("../SlotEditor.tsx")
    expect(editor).not.toContain("<FilterChip")
    const suggest = editor.indexOf("onPress={onSuggestGeneral}")
    expect(suggest).toBeGreaterThan(-1)
    expect(editor.slice(editor.lastIndexOf("<", suggest), suggest)).toMatch(/^<Button\b/)
    expect(editor).toMatch(/<PopoverMenu[\s\S]*?onSplit\(count\)[\s\S]*?\/>/)
    expect(read("../../primitives/PopoverMenu.tsx")).toContain('accessibilityRole="menuitem"')
  })
})
