import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { surfaceSource } from "../../__tests__/sourceGuards"

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")

const searchBody = strip(surfaceSource("search"))
const searchResults = strip(read("../search/SearchResults.tsx"))
const leaderboardRow = strip(read("../LeaderboardRow.tsx"))
const inbox = ["../MessagingListBody.tsx", "../inbox/inboxLayout.ts", "../inbox/ThreadRow.tsx"]
  .map((file) => strip(read(file)))
  .join("\n")
const composer = strip(read("../conversation/ConversationComposer.tsx"))
const convoStyles = strip(read("../conversation/transcriptStyles.ts"))
const composerStyles = strip(read("../conversation/composerStyles.ts"))
const reportRow = strip(read("../ReportRow.tsx"))
const eventCard = strip(read("../EventListCard.tsx"))
const listCard = strip(read("../listCard.ts"))
const people = strip(read("../SocialBody.tsx"))
const headerIconButton = strip(read("../HeaderIconButton.tsx"))

describe("every row answers the pointer", () => {
  it.each([
    ["SearchBody (recents + discovery links)", searchBody, 2],
    ["SearchResults (the person hit)", searchResults, 1],
    ["LeaderboardRow (the row search and both host screens share)", leaderboardRow, 1],
    ["MessagingListBody (thread rows)", inbox, 1],
    ["HeaderIconButton (the compose control both list roots draw)", headerIconButton, 1],
    ["ReportRow (the row every report list draws)", reportRow, 1],
    ["SocialBody (contacts + leaderboard entries)", people, 2],
  ])("%s branches on webHover with the 120ms webTransition", (_name, src, atLeast) => {
    expect(src).toContain("webHover")
    expect(src).toContain("webTransition")
    expect((src.match(/webHover\(state\)/g) ?? []).length).toBeGreaterThanOrEqual(atLeast)
  })

  it.each([
    ["EventListCard (the event card on the Events tab and in search)", eventCard],
    ["SearchBody (the suggested-person card)", searchBody],
    ["SocialBody (the person + suggestion rows)", people],
    ["MessagingListBody (the thread row + its overflow chip)", inbox],
  ])("%s reads its hover from the CONTAINER where the control is a sibling", (_name, src) => {
    expect(src).toContain("useRowHover()")
    expect(src).toContain("{...hoverProps}")
    expect(src).not.toContain("tapHovered")
  })

  it("uses the house fills: bgAlt on sand, surfaceTint + borderStrong on a card", () => {
    expect(searchBody).toMatch(/recentRowHovered: \{ backgroundColor: t\.colors\.bgAlt \}/)
    for (const src of [searchResults, leaderboardRow]) {
      expect(src).toMatch(
        /rowHovered: \{ backgroundColor: t\.colors\.surfaceTint, borderColor: t\.colors\.borderStrong \}/,
      )
    }
    expect(inbox).toMatch(/rowHovered: \{[\s\S]{0,160}?backgroundColor: t\.colors\.bgAlt/)
    expect(inbox).toMatch(
      /rowPressed: \{[\s\S]{0,160}?backgroundColor: wash\(t\.colors\.borderStrong, 0\.35, t\)/,
    )
    expect(inbox).not.toMatch(/rowPressed: \{[\s\S]{0,160}?transform/)
    expect(reportRow).toMatch(/active: \{[\s\S]{0,80}?backgroundColor: t\.colors\.bgAlt/)
    expect(reportRow).toMatch(
      /webHover\(state\) \|\| state\.pressed \? \(isCard \? cardStyles\.active : styles\.active\) : null/,
    )
    expect(listCard).toMatch(
      /active: \{\s*backgroundColor: t\.colors\.surfaceTint,\s*borderColor: t\.colors\.borderStrong,/,
    )
  })

  it("tags its Pressables for the coral keyboard ring instead of Chrome's blue UA outline", () => {
    for (const src of [
      searchBody,
      searchResults,
      leaderboardRow,
      inbox,
      reportRow,
      people,
      eventCard,
      composer,
    ]) {
      expect(src).toContain("focusRingProps")
    }
  })

  it("keeps the you-row's moss marker through a hover", () => {
    const order = leaderboardRow.indexOf("webHover(state) ? styles.rowHovered : null")
    const you = leaderboardRow.indexOf("you ? styles.leaderYouRow : null")
    expect(order).toBeGreaterThan(-1)
    expect(order).toBeLessThan(you)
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

describe("the coral links keep their contrast in EVERY state", () => {
  it("hovers with an underline on the label, never an opacity dim", () => {
    expect(searchBody).toMatch(/linkHovered: \{ textDecorationLine: "underline" \}/)
    expect(searchBody).not.toMatch(/linkHovered: \{ opacity/)
    expect(searchBody).toMatch(
      /webHover\(state\) \? styles\.linkHovered : null,?\s*\]\}\s*>\s*\{label\}/,
    )
  })
})

describe("coral TEXT is accentText", () => {
  it("the link ink clears AA in every layout, not only landscape", () => {
    expect(searchBody).toMatch(/clearLabel: \{\s*color: t\.colors\.accentText,/)
    expect(searchBody).not.toContain('t.colors.bloom["600"]')
    expect(searchBody).not.toContain("clearLabelExpanded")
  })
})

describe("the hoisted head's scroll edge", () => {
  it("SearchBody's head and the conversation bar both draw the on-sand rule", () => {
    expect(searchBody).toMatch(
      /expandedHead: \{[\s\S]{0,400}?borderBottomColor: wash\(t\.colors\.borderStrong, 0\.45, t\)/,
    )
    expect(convoStyles).toMatch(
      /headerHostExpanded: \{[\s\S]{0,300}?borderBottomColor: wash\(t\.colors\.borderStrong, 0\.45, t\)/,
    )
    expect(convoStyles).not.toMatch(/headerHostCompact: \{[\s\S]{0,200}?borderBottom/)
  })
})

describe("the event hit is the Events tab's card, led by the viewer's part", () => {
  it("draws the shared card with the search tile, no blurb, a two-line title and the role line", () => {
    expect(searchResults).toMatch(
      /<EventListCard\s+cleanup=\{cleanup\}\s+dateTile="searchHit"\s+showDescription=\{false\}\s+wrapTitle\s+showRole\s+\/>/,
    )
  })

  it("gives the title two lines with the badge flowing inline, and the info line one", () => {
    expect(eventCard).toMatch(
      /<Text style=\{styles\.title\} numberOfLines=\{2\}>\s*\{cleanup\.title\}/,
    )
    expect(eventCard).toContain('{"\\u00a0"}')
    expect(eventCard).toMatch(/style=\{\[styles\.subText, styles\.infoLine\]\} numberOfLines=\{1\}/)
  })

  it("keeps the Events tab's card as it was unless a caller opts in", () => {
    for (const fallback of [
      'dateTile = "eventCard"',
      "showDescription = true",
      "wrapTitle = false",
      "showRole = false",
      "onPress = pushCleanup",
    ]) {
      expect(eventCard).toContain(fallback)
    }
    expect(eventCard).toContain(
      "const showPill = !showRole || eventTakesRsvp(cleanup, viewerId, ended)",
    )
  })
})
