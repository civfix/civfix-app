import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

/**
 * Source-text guards for the two signup-slot surfaces. The package ships no RN renderer, so these read
 * the files - but each guards a rule that is invisible in review and expensive in the field.
 *
 *   1. NO `Modal` / `FlatList` / inner `ScrollView`. Both surfaces render inside a scroller that already
 *      exists: the gorhom bottom sheet, the portrait shell surface, or mobile's standalone formSheet.
 *      A nested vertical scroller swallows the sheet's pan gesture, a `FlatList` virtualises inside a
 *      parent scroll of unbounded height, and a `Modal` is exactly the gesture-swallow class
 *      `InlineDateTimePicker` exists to avoid. Regressing any of these produces a surface that LOOKS
 *      right and cannot be dragged, which no snapshot test would catch.
 *   2. Every `t("…")` key these files reference exists in `en/event-slots.json`. A typo'd key renders the
 *      raw key string to the user; i18next has no compile-time check and `i18n:check` only compares
 *      locale catalogs to each other, so a key missing from ALL FOUR would sail straight through.
 */
const SOURCES = {
  "SlotEditor.tsx": readFileSync(new URL("../SlotEditor.tsx", import.meta.url), "utf8"),
  "EventSlotsBlock.tsx": readFileSync(new URL("../EventSlotsBlock.tsx", import.meta.url), "utf8"),
  "EventSlotRow.tsx": readFileSync(new URL("../EventSlotRow.tsx", import.meta.url), "utf8"),
  "SlotWindowPicker.tsx": readFileSync(new URL("../SlotWindowPicker.tsx", import.meta.url), "utf8"),
}

const SCROLLER_SOURCES = {
  ...SOURCES,
  "InlineDateTimePicker.web.tsx": readFileSync(
    new URL("../InlineDateTimePicker.web.tsx", import.meta.url),
    "utf8",
  ),
  "InlineDateTimePicker.native.tsx": readFileSync(
    new URL("../InlineDateTimePicker.native.tsx", import.meta.url),
    "utf8",
  ),
  "DateTimeFieldRow.tsx": readFileSync(new URL("../DateTimeFieldRow.tsx", import.meta.url), "utf8"),
  "InlineDateTimePicker.shared.tsx": readFileSync(
    new URL("../InlineDateTimePicker.shared.tsx", import.meta.url),
    "utf8",
  ),
  "TimezoneField.tsx": readFileSync(new URL("../TimezoneField.tsx", import.meta.url), "utf8"),
}

describe("slot surfaces render inside their host's scroller", () => {
  for (const [name, source] of Object.entries(SCROLLER_SOURCES)) {
    it(`${name} imports no Modal, FlatList or ScrollView`, () => {
      const imports = source.match(/^import[\s\S]*?from\s+"[^"]+"$/gm)?.join("\n") ?? ""
      expect(imports).not.toMatch(/\bModal\b/)
      expect(imports).not.toMatch(/\bFlatList\b/)
      expect(imports).not.toMatch(/\bScrollView\b/)
      // ...and does not reach for one through a hook seam either.
      expect(source).not.toMatch(/useScrollHost/)
    })
  }

  it("the slot board settles at once (no pop spring on a claim, S51) and imports no reanimated", () => {
    expect(SOURCES["EventSlotRow.tsx"]).not.toMatch(/usePopScale|Animated/)
    for (const name of ["EventSlotsBlock.tsx", "EventSlotRow.tsx"] as const) {
      expect(SOURCES[name]).not.toMatch(/react-native-reanimated/)
    }
  })
})

describe("the date/time picker seam stays a seam", () => {
  const bodiesDir = fileURLToPath(new URL("..", import.meta.url))

  function sourceFiles(dir: string): string[] {
    const out: string[] = []
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry)
      if (statSync(full).isDirectory()) {
        if (entry !== "__tests__") out.push(...sourceFiles(full))
      } else if (entry.endsWith(".ts") || entry.endsWith(".tsx")) {
        out.push(full)
      }
    }
    return out
  }

  const files = sourceFiles(bodiesDir)

  it("keeps the base file to the two re-export lines Metro needs", () => {
    const base = readFileSync(new URL("../InlineDateTimePicker.tsx", import.meta.url), "utf8")
    const lines = base.trim().split("\n")
    expect(lines).toHaveLength(2)
    expect(lines[0]).toContain('from "./InlineDateTimePicker.web"')
    expect(lines[1]).toContain('from "./InlineDateTimePicker.types"')
  })

  it("names the optional native picker peer in the .native seam and nowhere else, so web never resolves it", () => {
    const importers = files
      .filter((file) => readFileSync(file, "utf8").includes("@react-native-community/datetimepicker"))
      .map((file) => file.slice(bodiesDir.length))
    expect(importers).toEqual(["InlineDateTimePicker.native.tsx"])
  })

  it("grants the same minute granularity on both seams, from one constant", () => {
    const types = readFileSync(new URL("../InlineDateTimePicker.types.ts", import.meta.url), "utf8")
    expect(types).toContain("export const TIME_PICKER_MINUTE_INTERVAL = 5")
    expect(SCROLLER_SOURCES["InlineDateTimePicker.web.tsx"]).toContain(
      "step={(minuteInterval ?? TIME_PICKER_MINUTE_INTERVAL) * 60}",
    )
    expect(SCROLLER_SOURCES["InlineDateTimePicker.native.tsx"]).toContain(
      "minuteInterval ?? TIME_PICKER_MINUTE_INTERVAL",
    )
    for (const name of [
      "InlineDateTimePicker.web.tsx",
      "InlineDateTimePicker.native.tsx",
      "DateTimeFieldRow.tsx",
      "InlineDateTimePicker.shared.tsx",
      "SlotWindowPicker.tsx",
    ] as const) {
      expect(SCROLLER_SOURCES[name], `${name} hardcodes a minute step`).not.toMatch(
        /minuteInterval=\{\d/,
      )
    }
  })

  it("gives the web inputs a keyboard focus indicator, drawn by the row around them", () => {
    // The redesign moved the indicator off the bare input (a second box around the value) onto the row's
    // 2pt action border, so the input's own outline may go only because both inputs report focus up.
    const web = SCROLLER_SOURCES["InlineDateTimePicker.web.tsx"]
    const row = SCROLLER_SOURCES["DateTimeFieldRow.tsx"]
    expect(web).not.toContain('data-focus-ring=""')
    expect(web.match(/\{\.\.\.focusHandlers\}/g) ?? []).toHaveLength(2)
    expect(web.match(/focused=\{focused\}/g) ?? []).toHaveLength(2)
    expect(web).toContain("onFocus: () => setFocused(true), onBlur: () => setFocused(false)")
    expect(row.match(/focused \? styles\.fieldRowFocused : null/g) ?? []).toHaveLength(2)
    expect(row).toMatch(/fieldRowFocused: \{\s*borderWidth: 2,\s*borderColor: t\.colors\.action,/)
  })

  it("leaves the row chrome out of the a11y tree when the native input is the control", () => {
    const row = SCROLLER_SOURCES["DateTimeFieldRow.tsx"]
    expect(row).toContain("const controlOwnsAccessibility = nativeControl !== undefined")
    expect(row).toContain("? { focusable: false }")
    expect(row).toContain("aria-hidden={controlOwnsAccessibility || undefined}")
    expect(row).not.toMatch(/<Pressable[\s\S]*?accessibilityRole="button"/)
  })

  it("shows the formatted value on web, with the browser's own date and time field as an invisible picker", () => {
    // The bare input drew the browser's mask ("mm/dd/yyyy", "--:-- --") and machine format ("10/25/2026")
    // where every other surface says "Sun, Oct 25" and "8:33 PM".
    const web = SCROLLER_SOURCES["InlineDateTimePicker.web.tsx"]
    const row = SCROLLER_SOURCES["DateTimeFieldRow.tsx"]
    expect(web).not.toContain("valueSlot")
    expect(web.match(/nativeControl=\{/g) ?? []).toHaveLength(2)
    expect(web).toMatch(/opacity: 0,[\s\S]*?pointerEvents: "none",/)
    expect(web.match(/onPress=\{open\}/g) ?? []).toHaveLength(2)
    expect(web.match(/onKeyDown=\{onKeyDown\}/g) ?? []).toHaveLength(2)
    expect(row).toMatch(/<Text\s+variant="body"[\s\S]*?>\s*\{value\}\s*<\/Text>/)
  })

  it("leaves no reference to the retired month grid", () => {
    const referrers = files
      .filter((file) => readFileSync(file, "utf8").includes("MonthCalendarGrid"))
      .map((file) => file.slice(bodiesDir.length))
    expect(referrers).toEqual([])
  })
})

/** Comments stripped - these guards are about the CODE, and the prose deliberately names the mistakes. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
}

describe("EventSlotsBlock serialises claims across ALL rows", () => {
  const source = code(SOURCES["EventSlotsBlock.tsx"])
  const row = code(SOURCES["EventSlotRow.tsx"])

  it("disables every pill off the SHARED mutation, not just the tapped row", () => {
    // The viewer's slot is a singular resource: two overlapping PUTs resolve last-RESPONSE-wins, so
    // tapping row A then row B could leave the detail cache marking A as `mine` while the server holds
    // B. `pendingSlotId` still exists, but only to say which pill DIMS.
    expect(source).toContain("const boardBusy = general ? join.isPending : claim.isPending")
    expect(source).toContain("busy={boardBusy}")
    expect(source).toContain("pending={pendingSlotId === slot.id}")
    expect(source).not.toContain("busy={pendingSlotId === slot.id}")
  })

  it("refuses to re-enter the mutation while one is in flight", () => {
    // `disabled` is a render-time guard; a queued tap can still land. This is the runtime half.
    expect(source).toContain("if (boardBusy) return")
  })

  it("keeps the pill for the HOST of a ticketed event, who is never `registered`", () => {
    // The registration gate exists to leave one primary CTA for someone who has not committed; a host
    // has no registration to make and still owns this board.
    expect(source).toContain("const showButton = !ticketed || viewer.registered || viewer.actsAsHost")
  })

  it("fills the button only when it is the one way in for a viewer who has not committed", () => {
    expect(source).toContain(
      'ordered.length === 1 && (viewerState === "not_going" || viewerState === "signed_out") && showButton',
    )
  })

  it("counts the facepile's +N against the names PRINTED, not the two-name cap", () => {
    // A follow-gated viewer (or a slot the 50-row roster cap truncated) is handed fewer names than the
    // cap, and `claimed - 2` then understates the overflow against the row's own capacity line.
    expect(row).toContain("facePileOverflow(slot.claimed, people.length)")
    expect(source).not.toContain("slot.claimed - 2")
    expect(row).not.toContain("slot.claimed - 2")
  })

  it("draws sign up, switch and leave with the shared compact Button (36 visual, 44 hit)", () => {
    expect(row.match(/<Button\b/g) ?? []).toHaveLength(2)
    expect(row).toContain('size="compact"')
    expect(row).not.toMatch(/height: 30|PILL_HIT_SLOP/)
  })

  it("prints one honest head summary for all three board shapes", () => {
    // A null capacity means at least one slot is unlimited, and printing a sum then would understate an
    // event that can take everyone - so those boards print the claim count, or say nobody has yet.
    expect(source).toContain("slotBoardSummary(slots)")
    expect(source).toContain('summary.kind === "capped" && summary.capacity !== null && summary.capacity > 0')
    expect(source).toContain('t("row.remaining", { count: summary.capacity - summary.claimed })')
    expect(source).toContain('t("block.signed_up"')
    expect(source).toContain('t("block.none_signed_up")')
  })

  it("keeps the disclosure a SIBLING of the pill, never its parent", () => {
    // RNW renders Pressable as a <button>; nesting one inside another is invalid DOM the browser
    // silently re-parents, which is why the row was never a single tap target.
    expect(row).toMatch(/<\/Pressable>\s*\{button \?/)
    expect(row).toContain("accessibilityState={{ expanded }}")
  })

  it("derives the hidden count from the DTO's claimed, never from the roster array", () => {
    // One rule covers three truncations: the follow-only filter, the 50-row roster cap, and a roster
    // that is momentarily behind the detail.
    const call = row.match(/slotPeopleView\(\{[\s\S]*?\}\)/)?.[0] ?? ""
    expect(call).toContain("claimed: slot.claimed")
    expect(source).not.toContain("attendees.length -")
    expect(row).not.toContain("attendees.length -")
  })

  it("reads the roster through the SHARED attendees query, not a request of its own", () => {
    expect(source).toContain("useCleanupAttendees(cleanupId)")
    expect(source).toContain("claimantsBySlot(")
    expect(source).not.toContain("api.")
    expect(row).not.toContain("api.")
  })
})

describe("an ENDED event's slot board is read-only, not just a DONE one", () => {
  const detail = code(readFileSync(new URL("../EventDetailBody.tsx", import.meta.url), "utf8"))

  it("passes readonly for an event whose window has passed, so no pill is tappable", () => {
    expect(detail).toContain("const boardClosed = isDone || isCancelled || isEnded")
    expect(detail).toContain("readonly={boardClosed}")
  })

  it("takes `ended` from the SHARED lifecycle helper, not a second local clock rule", () => {
    expect(detail).toContain("const isEnded = hasEventEnded(cleanup, now)")
    expect(detail).toContain('from "./eventLifecycle"')
  })

  it("maps the server's ended refusal onto its own copy instead of the slot-filled line", () => {
    const block = code(SOURCES["EventSlotsBlock.tsx"])
    expect(block).toContain("claimSlotErrorKey(code, appErrorFields(err))")
    expect(block).not.toContain('t("error.full")')
  })
})

describe("a LIVE event with no slots still has a way in", () => {
  const detail = code(readFileSync(new URL("../EventDetailBody.tsx", import.meta.url), "utf8"))
  const block = code(SOURCES["EventSlotsBlock.tsx"])

  it("falls back to a one-row general board instead of a sentence with no join path", () => {
    // Reachable for an event the default-slot backfill has not reached, and off any `getCleanup`
    // cached before it. A notice with no pill, no slot and no guest line strands the
    // viewer on a live event they cannot sign up for.
    expect(detail).toContain("generalSlotBoard({ title: generalTitle, joined: going, going: cleanup.going })")
    expect(detail).toContain("cleanup.slots.length === 0 && isUpcoming && !actsAsHost && !hasTicketTypes")
    expect(detail).toContain("cleanup.slots.length > 0 ? cleanup.slots : generalBoard")
    expect(detail).toContain(
      'mode={generalBoard ? "general" : hasTicketTypes ? "registration" : "claim"}',
    )
    expect(detail).toContain("onGuestRsvp={onSignedOutRsvp}")
  })

  it("commits that row through the event's join/leave mutation, never a claim on a synthetic id", () => {
    expect(block).toContain("const join = useJoinCleanup(cleanupId)")
    expect(block).toContain("const { mutate: mutateJoin } = join")
    expect(block).toContain("mutateJoin(slotId === null, {")
    expect(block).toContain('const general = mode === "general"')
  })

  it("keeps an explicit Leave event in the title menu, confirmed, the only place membership is dropped", () => {
    expect(detail).toContain('t("actions.leave")')
    expect(detail).toMatch(/const canLeave =\s*!actsAsHost && isUpcoming/)
    expect(detail).toContain("<LeaveEventSheet")
  })

  it("draws no board for a cancelled event, or a closed one nobody claimed a slot on", () => {
    expect(detail).toContain("{boardSlots ? (")
    expect(detail).toMatch(/isCancelled \|\| \(boardClosed && !anyClaimed\) \? null/)
    expect(detail).toContain('t("event-slots:block.none_yet")')
  })
})

describe("the slot editor validates against the EVENT's window, not just the row", () => {
  const editor = code(SOURCES["SlotEditor.tsx"])
  const form = code(readFileSync(new URL("../CleanupForm.tsx", import.meta.url), "utf8"))
  const formModel = code(readFileSync(new URL("../cleanupFormModel.ts", import.meta.url), "utf8"))

  it("passes the event window into the per-row error the card paints", () => {
    expect(editor).toContain("slotDraftError(draft, claimed, window)")
  })

  it("renders the window picker only for a row that HAS a window and an event end", () => {
    expect(editor).toContain("timed && window && eventEnd && draft.startsAt && draft.endsAt")
  })

  it("feeds the editor the same window the submit gate uses", () => {
    expect(form).toContain("window={cleanupFormWindow(value)}")
    expect(formModel).toMatch(/slotsValid\([\s\S]*?cleanupFormWindow\(value\),/)
  })

  it("offers Split into shifts only inside the caps and floors the schema enforces", () => {
    const form = code(readFileSync(new URL("../eventSlotsForm.ts", import.meta.url), "utf8"))
    expect(form).toContain("existing.length + count > MAX_EVENT_SLOTS")
    expect(form).toContain("count <= MAX_GENERATED_SHIFTS")
    expect(form).toContain("shift.end - shift.start < MIN_SLOT_DURATION_MS")
  })

  it("offers only the reachable split counts in its menu, and de-dupes a second tap", () => {
    // The redesign moved the counts from a row of greyed chips into one menu, so an out-of-reach count
    // is left out of the menu and the action itself is hidden when no count fits.
    expect(editor).toContain("const offeredSplits = splitCounts(eventWindow, value, shiftTitle)")
    expect(editor).toContain("eventWindow !== null && offeredSplits.length > 0 ? (")
    expect(editor).toContain("items={SHIFT_SPLIT_COUNTS.filter((count) => offeredSplits.includes(count)).map(")
    expect(editor).toMatch(/generateShiftDrafts\([\s\S]*?value,\s*\)/)
  })

  it("offers its own time only once the event HAS an end, and says why until then", () => {
    // Set a time is now the own-time switch: no switch without an end (so no tap that does nothing),
    // the hint in its place, and the handler still refusing an end-less window.
    expect(editor).toMatch(/\{eventEnd \? \(\s*<Toggle\s+label=\{t\("editor\.own_time"\)\}/)
    expect(editor).toMatch(/\{!eventEnd \? \(\s*<Text[^>]*>\{t\("editor\.time_needs_event_end"\)\}/)
    expect(editor).toContain("if (!window || !eventEnd || timed) return")
  })

  it("refuses to remove the LAST card, and says why", () => {
    // Every event needs a board, so the floor is an affordance (a disabled control with a hint) plus the
    // step gate - never a silent no-op inside removeSlotDraft.
    expect(editor).toContain("disabled={total === 1}")
    expect(editor).toContain('t("editor.remove_last_hint")')
  })

  it("offers the common first slot as a one-tap chip instead of prefilling every board alike", () => {
    expect(editor).toContain("value.every(isBlankSlotDraft)")
    expect(editor).toContain('t("editor.suggest_general")')
    expect(editor).toContain('index === 0 ? "editor.title_placeholder_first" : "editor.title_placeholder"')
  })

  it("tells the host of an end-less event that timing a slot will store the end it shows", () => {
    const edit = code(readFileSync(new URL("../EditCleanupBody.tsx", import.meta.url), "utf8"))
    expect(editor).toContain("eventEndUnsaved && timed")
    expect(editor).toContain('t("editor.time_stores_event_end"')
    expect(form).toContain("eventEndUnsaved={eventEndUnsaved}")
    expect(edit).toContain("eventEndUnsaved={cleanup.endsAt == null}")
  })
})

describe("the edit form's capacity-below-claimed error actually blocks Save", () => {
  const form = code(readFileSync(new URL("../CleanupForm.tsx", import.meta.url), "utf8"))
  const formModel = code(readFileSync(new URL("../cleanupFormModel.ts", import.meta.url), "utf8"))
  const edit = code(readFileSync(new URL("../EditCleanupBody.tsx", import.meta.url), "utf8"))
  const create = code(readFileSync(new URL("../CreateCleanupBody.tsx", import.meta.url), "utf8"))

  it("threads the live claim counts through the submit gate", () => {
    expect(formModel).toMatch(/slotsValid\(\s*value\.slots,/)
    // The >=1 slot floor has no exemption: the edit route is never offered for an ended event, and the
    // server refuses a slot change on one regardless, so there is nothing for a knob to unlock.
    expect(edit).toContain("isCleanupFormComplete(form, cleanup.slots)")
    expect(form).not.toContain("requireSlot")
    expect(formModel).not.toContain("requireSlot")
  })

  it("leaves the CREATE gate exactly as it was - a brand-new slot has no claims", () => {
    expect(create).toContain("isCleanupFormComplete(form)")
    expect(create).not.toMatch(/isCleanupFormComplete\(form,/)
  })
})

/** `key`, `key_one` or `key_other` - a plural key never exists under its bare path. */
function catalogHas(catalog: Record<string, unknown>, path: string): boolean {
  const parts = path.split(".")
  const leaf = parts.pop()
  if (!leaf) return false
  let node: unknown = catalog
  for (const part of parts) {
    if (typeof node !== "object" || node === null) return false
    node = (node as Record<string, unknown>)[part]
  }
  if (typeof node !== "object" || node === null) return false
  const obj = node as Record<string, unknown>
  return leaf in obj || `${leaf}_one` in obj || `${leaf}_other` in obj
}

describe("slot surfaces reference only real event-slots keys", () => {
  const catalog = JSON.parse(
    readFileSync(new URL("../../i18n/locales/en/event-slots.json", import.meta.url), "utf8"),
  ) as Record<string, unknown>

  for (const [name, source] of Object.entries(SOURCES)) {
    it(`${name}'s keys all exist in en/event-slots.json`, () => {
      // Dotted lowercase literals are the i18n keys in these two files; nothing else in them is quoted
      // in that shape (style values are single words, module specifiers carry a slash or a leading dot).
      const keys = [...source.matchAll(/"([a-z][a-z0-9_]*\.[a-z0-9_]+)"/g)].map((m) => m[1] ?? "")
      expect(keys.length).toBeGreaterThan(0)
      const missing = keys.filter((key) => !catalogHas(catalog, key))
      expect(missing).toEqual([])
    })
  }
})
