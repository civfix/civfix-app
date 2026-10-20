import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { surfaceSource } from "../../__tests__/sourceGuards"

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")

const searchBody = strip(surfaceSource("search"))
const personRow = strip(read("../../primitives/PersonRow.tsx"))
const eventRow = strip(read("../EventRow.tsx"))
const inbox = ["../MessagingListBody.tsx", "../inbox/inboxLayout.ts", "../inbox/ThreadRow.tsx"]
  .map((file) => strip(read(file)))
  .join("\n")
const composer = strip(read("../conversation/ConversationComposer.tsx"))
const convoStyles = strip(read("../conversation/transcriptStyles.ts"))
const composerStyles = strip(read("../conversation/composerStyles.ts"))
const reportRow = strip(read("../ReportRow.tsx"))
const events = strip(read("../EventsBody.tsx"))
const iconButton = strip(read("../../primitives/IconButton.tsx"))

describe("every row answers the pointer", () => {
  it.each([
    ["SearchBody (recent searches)", searchBody, 1],
    ["PersonRow (every person list: search, people, followers, rosters, leaderboard)", personRow, 1],
    ["EventRowView (events in search and on profiles)", eventRow, 1],
    ["MessagingListBody (thread rows)", inbox, 1],
    ["IconButton (the compose control both list roots draw, via HeaderIconButton)", iconButton, 1],
    ["ReportRow (the row every report list draws)", reportRow, 1],
  ])("%s branches on webHover with the 120ms webTransition", (_name, src, atLeast) => {
    expect(src).toContain("webHover")
    expect(src).toContain("webTransition")
    expect((src.match(/webHover\(state\)/g) ?? []).length).toBeGreaterThanOrEqual(atLeast)
  })

  it.each([
    ["MessagingListBody (the thread row + its overflow chip)", inbox],
  ])("%s reads its hover from the CONTAINER where the control is a sibling", (_name, src) => {
    expect(src).toContain("useRowHover()")
    expect(src).toContain("{...hoverProps}")
    expect(src).not.toContain("tapHovered")
  })

  it("keeps a person row's one trailing control a SIBLING of the pressable, never nested inside it", () => {
    const pressable = personRow.slice(personRow.indexOf("<Pressable"), personRow.indexOf("</Pressable>"))
    expect(pressable).not.toContain("{trailing}")
    expect(personRow).toMatch(/<\/Pressable>[\s\S]*?\{trailing \? <View style=\{styles\.trailing\}>\{trailing\}<\/View> : null\}/)
  })

  it("uses the house fill on hover and press", () => {
    expect(searchBody).toMatch(/recentRowActive: \{ backgroundColor: t\.colors\.fill \}/)
    for (const src of [personRow, eventRow, reportRow]) {
      expect(src).toMatch(/active: \{[\s\S]{0,80}?backgroundColor: t\.colors\.fill/)
      expect(src).toMatch(/webHover\(state\) \|\| state\.pressed\)? \? styles\.active : null/)
    }
    expect(inbox).toMatch(/rowHovered: \{[\s\S]{0,160}?backgroundColor: t\.colors\.fill/)
    expect(inbox).toMatch(/rowPressed: \{\s*backgroundColor:/)
    expect(inbox).not.toMatch(/rowPressed: \{[\s\S]{0,160}?transform/)
  })

  it("tags its Pressables for the keyboard ring instead of Chrome's blue UA outline", () => {
    for (const src of [searchBody, personRow, eventRow, inbox, reportRow, composer]) {
      expect(src).toContain("focusRingProps")
    }
  })
})

describe("the chat composer has a visible focus state", () => {
  it("draws the coral ring from the input's OWN focus, not focusRingProps", () => {
    expect(composer).toContain("onFocus={() => setInputFocused(true)}")
    expect(composer).toContain("onBlur={() => setInputFocused(false)}")
    expect(composer).toContain("inputFocused ? styles.inputFocused : null")
  })

  it("uses the same tokens the search field's ring uses", () => {
    expect(composerStyles).toMatch(/inputFocused: inputFocusedStyle\(t, \{\}\),/)
  })
})

describe("section actions are the shared tertiary Button", () => {
  it("draws See all, See on map and Clear through Button, not a hand-rolled link", () => {
    expect(searchBody).not.toMatch(/LinkAction/)
    expect(searchBody).not.toMatch(/linkHovered|clearLabel/)
    expect((searchBody.match(/variant="tertiary"/g) ?? []).length).toBeGreaterThanOrEqual(2)
  })
})

describe("the hoisted head's scroll edge", () => {
  it("SearchBody's head and the conversation bar both draw the separator rule", () => {
    expect(searchBody).toMatch(
      /expandedHead: \{[\s\S]{0,400}?borderBottomWidth: 1, borderBottomColor: t\.colors\.separator/,
    )
    expect(convoStyles).toMatch(
      /headerHostExpanded: \{[\s\S]{0,300}?borderBottomWidth: 1, borderBottomColor: t\.colors\.separator/,
    )
    expect(convoStyles).not.toMatch(/headerHostCompact: \{[\s\S]{0,200}?borderBottom/)
  })
})

describe("the event row is one uniform row", () => {
  it("gives the title two lines and keeps the info and place lines to one each", () => {
    expect(eventRow).toMatch(/numberOfLines=\{2\}/)
    // Info line, place, and the distance that rides the place line without being cut off.
    expect((eventRow.match(/numberOfLines=\{1\}/g) ?? []).length).toBe(3)
    expect(eventRow).toMatch(/distance: \{\s*flexShrink: 0,/)
    expect(eventRow).not.toMatch(/RsvpPill/)
  })
})
