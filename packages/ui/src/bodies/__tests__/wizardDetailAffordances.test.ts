import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")

const toggle = strip(read("../../primitives/Toggle.tsx"))
const toggleRow = strip(read("../../primitives/ToggleRowContent.tsx"))
const settingsToggle = strip(read("../../primitives/SettingsToggle.web.tsx"))
const locationPicker = strip(read("../../map/LocationPicker.web.tsx"))
const addressSearch = strip(read("../AddressSearch.tsx"))
const linkedEvent = strip(read("../LinkedEventCard.tsx"))
const linkedReport = strip(read("../LinkedReportCard.tsx")) + strip(read("../ReportRow.tsx"))
const notifications = strip(read("../NotificationsBody.tsx"))
const rsvpPill = strip(read("../../primitives/RsvpPill.tsx"))
const eventDetail = strip(read("../EventDetailBody.tsx"))

describe("Toggle: one row, one tab stop", () => {
  it("takes the label column out of the tab order with BOTH the web and the native prop", () => {
    expect(toggle).toContain("<ToggleRowContent")
    expect(toggleRow).toMatch(/focusable=\{false\}/)
    expect(toggleRow).toMatch(/tabIndex: -1/)
  })

  it("leaves the switch as the single stop that owns the role, the label and the ring", () => {
    expect(settingsToggle).toContain('accessibilityRole="switch"')
    expect(settingsToggle).toContain("focusRingProps")
    expect(toggle).toMatch(/label=\{label\}/)
    expect(toggleRow).toMatch(/accessibilityLabel=\{label\}/)
    expect(toggle).not.toMatch(/accessibilityRole/)
    expect(toggleRow).not.toMatch(/accessibilityRole/)
  })

  it("keeps the label column clickable, and ring-tagged so a click cannot paint the UA outline", () => {
    expect(toggle).toMatch(/onValueChange=\{onValueChange\}/)
    expect(toggleRow).toMatch(/onPress=\{\(\) => onValueChange\(!value\)\}/)
    expect(toggleRow).toContain("focusRingProps")
  })
})

describe("controls that are not RNW Pressables still get the house ring", () => {
  it("LocationPicker.web's Reset writes the data attribute by hand", () => {
    const resetButton = locationPicker.match(/<button[\s\S]*?onClick=\{onReset\}[\s\S]*?>/)?.[0] ?? ""
    expect(resetButton).toContain('data-focus-ring=""')
    expect(locationPicker).toMatch(/overlayReset: \{[\s\S]*?borderRadius: t\.radius\.pill/)
  })

  it("AddressSearch answers focus on the WRAPPER, since webInputReset strips the input's UA ring", () => {
    expect(addressSearch).toContain("webInputReset")
    expect(addressSearch).toMatch(/style=\{\[styles\.field, focused \? styles\.fieldFocused : null\]\}/)
    expect(addressSearch).toMatch(/onFocus=\{\(\) => \{\s*setFocused\(true\)/)
    expect(addressSearch).toMatch(/onBlur=\{\(\) => setFocused\(false\)\}/)
    expect(addressSearch).toMatch(/fieldFocused: inputFocusedStyle\(t\),\n {2}input: \{/)
  })
})

describe("the composer's two attach lists speak one web vocabulary", () => {
  it.each([
    ["LinkedEventCard", linkedEvent],
    ["LinkedReportCard", linkedReport],
  ])("%s carries the focus ring, the cursor, the hover branch and the house transition", (_name, src) => {
    expect(src).toContain("focusRingProps")
    expect(src).toContain("webTransition")
    expect(src).toContain("webCursor")
    expect(src).toContain("webHover(state)")
  })

  it("LinkedReportCard hovers with a FILL, because an opacity dim is invisible on a white card", () => {
    const active = linkedReport.match(/\n {2}active: \{([\s\S]*?)\n {2}\},/)?.[1] ?? ""
    expect(active).toContain("t.colors.fill")
    expect(active).not.toContain("opacity")
  })

  it("hovering a SELECTED picker card keeps its selection border", () => {
    expect(linkedReport).toMatch(/selectable && selected \? styles\.selected : null/)
    expect(linkedReport).toMatch(/selected: \{\s*borderColor: t\.colors\.action/)
    const active = linkedReport.match(/\n {2}active: \{([\s\S]*?)\n {2}\},/)?.[1] ?? ""
    expect(active).not.toContain("borderColor")
  })

  it("the remove (x) sibling is ring-tagged on both cards", () => {
    for (const src of [linkedEvent, linkedReport]) {
      const removeButton = src.match(/onPress=\{onRemove\}[\s\S]*?style=\{/)?.[0] ?? ""
      expect(removeButton).toContain("focusRingProps")
    }
  })
})

describe("NotificationsBody rows answer the pointer like every other list root", () => {
  it("branches on webHover with the 120ms webTransition and is ring-tagged", () => {
    expect(notifications).toContain("webHover(state)")
    expect(notifications).toContain("webTransition")
    const row = notifications.slice(notifications.indexOf("<Pressable"), notifications.indexOf("</Pressable>"))
    expect(row).toContain("focusRingProps")
  })

  it("marks unread by section, weight and the inbox's coral dot, never by a filled card", () => {
    expect(notifications).toMatch(/variant=\{item\.read \? "body" : "headline"\}/)
    expect(notifications).toContain("{item.read ? null : <View style={styles.unreadDot} />}")
    expect(notifications).toMatch(/unreadDot: \{[\s\S]*?backgroundColor: t\.colors\.action,/)
    expect(notifications).not.toMatch(/rowUnread/)
  })
})

describe("the event detail leads with the slot board, not an RSVP", () => {
  it("the RSVP pill fills its cell only when the caller opts in, and only in landscape", () => {
    expect(rsvpPill).toMatch(/fill = false/)
    expect(rsvpPill).toMatch(/const fillCell = stretchToCell && fill/)
    expect(rsvpPill).toMatch(/const stretchToCell = useLayoutMode\(\) === "expanded"/)
    const visualFill = rsvpPill.match(/\n {2}visualFill: \{([\s\S]*?)\n {2}\},/)?.[1] ?? ""
    expect(visualFill).toContain("flexGrow: 1")
    expect(rsvpPill).toMatch(/POP_ENABLED \?[\s\S]*?fillCell \? styles\.visualFill : null/)
  })

  it("keeps the hugging pill on the linked card and the event card, never a stretched one", () => {
    const rsvpElements = (src: string) =>
      src.split("<RsvpPill").slice(1).map((seg) => seg.slice(0, seg.indexOf("/>")))
    const cards: Array<[string, string]> = [
      ["LinkedEventCard", linkedEvent],
      ["EventRow", strip(read("../EventRow.tsx"))],
    ]
    const filled = cards.flatMap(([name, src]) =>
      rsvpElements(src).filter((el) => /\bfill\b/.test(el)).map(() => name),
    )
    expect(filled).toEqual([])
    expect(cards.every(([, src]) => rsvpElements(src).length > 0)).toBe(true)
    expect(strip(read("../EventsBody.tsx"))).not.toMatch(/RsvpPill/)
    expect(strip(read("../search/SearchResults.tsx"))).not.toMatch(/RsvpPill/)
  })

  it("the detail asks WHERE you will help, so it mounts no RsvpPill at all", () => {
    expect(eventDetail).not.toMatch(/<RsvpPill\b/)
    expect(eventDetail).not.toMatch(/\bRsvpPill\b/)
  })

  it("answers when, where and am-I-in first, then puts the commitment above what the event is about", () => {
    const status = eventDetail.indexOf("<EventTitleBlock")
    const board = eventDetail.indexOf("<EventSlotsBlock")
    const about = eventDetail.indexOf("<EventAboutSection")
    const host = eventDetail.indexOf("<EventHostSection")
    expect(status).toBeGreaterThan(-1)
    expect(status).toBeLessThan(board)
    expect(board).toBeLessThan(about)
    expect(about).toBeLessThan(host)
    expect(eventDetail.match(/<EventSlotsBlock/g) ?? []).toHaveLength(1)
  })

  it("keeps Share in reach as a button and Repost, Flag and Leave in one title menu", () => {
    const titleRow = eventDetail.match(/<View style=\{styles\.titleRow\}>[\s\S]*?\n {6}<\/View>/)?.[0] ?? ""
    expect(titleRow).toContain("iconMap.Ellipsis")
    expect(titleRow).toContain("<PopoverMenu")
    for (const key of ['key: "repost"', 'key: "flag"', 'key: "leave"']) {
      expect(eventDetail).toContain(key)
    }
    expect(eventDetail).not.toContain('key: "share"')
    expect(eventDetail).toContain('label={t("actions.share")}')
  })

  it("gives a member an explicit, destructive way out that asks first", () => {
    expect(eventDetail).toMatch(/key: "leave",[\s\S]{0,200}destructive: true/)
    expect(eventDetail).toContain("const { mutate: mutateJoin } = join")
    expect(eventDetail).toContain("else mutateJoin(true, done)")
    expect(eventDetail).toContain("<LeaveEventSheet")
  })

  it("offers Leave only to a non-host who holds a place on an upcoming event", () => {
    expect(eventDetail).toMatch(
      /const canLeave =\s*!actsAsHost && isUpcoming && \(ticketed \? registration\?\.canCancel !== false : going\)/,
    )
    expect(eventDetail).toMatch(/\.\.\.\(canLeave\s*\?\s*\[\s*\{\s*key: "leave",/)
  })
})
