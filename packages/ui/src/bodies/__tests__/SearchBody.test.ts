import { describe, expect, it } from "vitest"
import { getSearchBodyMode } from "../search/searchRecentStore"
import { surfaceSource } from "../../__tests__/sourceGuards"

describe("SearchBody state", () => {
  it("keeps the resting search page for a blank navigation query", () => {
    // Resting is the discovery surface while the docked bar is unfocused, or "Recently searched" once it
    // pins (Apple-Music model), never Browse tiles.
    expect(getSearchBodyMode("   ")).toBe("resting")
  })

  it("switches to grouped results for a typed navigation query", () => {
    expect(getSearchBodyMode("Echo Park")).toBe("results")
  })
})

/**
 * The resting surface's TOP-ANCHORED layout. The package ships no RN renderer, so these are source-text
 * guards. Bottom-anchoring this surface while a soft keyboard is up pushes the "Recently searched" header
 * to ~335pt down the screen and was rejected, so the void between a short recents list and the search
 * field is the deliberate trade, not the bug.
 */
describe("SearchBody top-anchored recents", () => {
  const source = surfaceSource("search")

  it("top-anchors the recents surface: one unconditional content style, no flex-end", () => {
    // A single content style, applied as a bare style (not an array), so there is no seam for a
    // keyboard-conditional variant to slip back into. The banned properties are asserted against the whole
    // file, so a RENAMED reintroduction (`contentBottom`, `contentKeyboard`, …) reds too.
    expect(source).toMatch(/contentContainerStyle=\{styles\.content\}/)
    expect(source).not.toMatch(/contentContainerStyle=\{\[/)
    expect(source).not.toMatch(/contentPinned/)
    expect(source).not.toMatch(/bottomAnchored/)
    expect(source).not.toMatch(/flexGrow/)
    expect(source).not.toMatch(/justifyContent: "flex-end"/)
  })

  it("keeps the resting bottom spacer, unconditionally, so the dock is always cleared", () => {
    // This spacer clears the RESTING dock. It must stay unguarded (under flex-end the LAST child becomes
    // the anchor, so a keyboard-conditional layout drops it), or the tail of the discovery list sits under
    // the dock.
    expect(source).toMatch(/\n\s*<View style=\{styles\.bottomPad\} \/>\n/)
    expect(source).not.toMatch(/\? null : <View style=\{styles\.bottomPad\}/)
    expect(source).toMatch(/bottomPad: \{ height: t\.space\["8"\] \}/)
  })

  it("reads no keyboard signal: this surface's layout is keyboard-independent", () => {
    // The dock's `keyboardReserve` publish and the web visual-viewport inset both still exist (the native
    // reveal layer's padding consumes the reserve), but SearchBody must not read either one: the moment it
    // does, some layout here is keyboard-conditional again.
    expect(source).not.toMatch(/^import[^\n]*useKeyboardInset/m)
    expect(source).not.toMatch(/useKeyboardInset\(\)/)
    expect(source).not.toMatch(/state\.keyboardReserve/)
  })

  it("freezes the rendered surface during a Search EXIT so no remount lands on the fade frames", () => {
    // DERIVED, not published: `selectView` clears `query` in the SAME store update that changes `view`, so
    // a flag published from an effect would commit one render after the swap it exists to prevent.
    expect(source).toMatch(/isSearchBodyFrozen\(view, exitSettled\)/)
    expect(source).toMatch(/resolveSearchSurfaceState\(live, heldRef\.current, frozen\)/)
  })

  it("makes ONE surface decision, so the recents<->discovery swap cannot fire underneath the freeze", () => {
    // If SearchResting read `pinned` itself, that second swap would fire ~1 frame after the
    // results->resting one, mounting Discovery's three react-query sections plus a horizontal ScrollView
    // of avatar cards on the fade frames. Both gates below read the single frozen `surface`, never `pinned`.
    expect(source).not.toMatch(/\{pinned \? <RecentlySearched/)
    expect(source).toMatch(/const showRecents = surface === "recents" && \(!expanded \|\| recentCount > 0\)/)
    expect(source).toMatch(/const showDiscovery = surface === "discovery" \|\| expanded/)
    // `expanded` is a LAYOUT prop (it only tells Discovery to yield its large title to the landscape
    // head, see bodies/__tests__/searchField.test.ts) plus, here, the landscape-only rule that discovery STAYS under
    // the focused field. With `expanded` false (compact) the two gates are exact opposites.
    expect(source).toMatch(/\{showRecents \? <RecentlySearched \/> : null\}/)
    expect(source).toMatch(/\{showDiscovery \? <Discovery expanded=\{expanded\} \/> : null\}/)
  })

  it("never lands the LANDSCAPE search entry on an empty card, and keeps discovery in the tab order", () => {
    // Both of Search's primary entries focus the field. Unmounting the whole discovery surface on the
    // pinned swap would land a first-run viewer on one grey placeholder line over ~750px of sand, and the
    // 25 controls below the field would leave the DOM the moment it took focus (the next Tab would exit
    // the document: WCAG 2.1.1 over a whole region).
    expect(source).toContain("const recentCount = useSearchRecentStore((state) => state.recent.length)")
    // With nothing recorded there is no recents block at all in expanded: the empty-recents copy has no
    // job under a field that has just been focused.
    expect(source).toMatch(/recentCount > 0/)
  })

  it("gates the freeze on the DOCK MORPH's settle, never on a keyboard signal", () => {
    // The POSITIVE half is what makes this more than a restatement of the `reads no keyboard signal` case
    // above: the freeze's release must come from the morph's own settle flag. The moment its condition
    // reads a keyboard value instead, some layout here is keyboard-conditional again.
    expect(source).toMatch(/state\.searchExitSettled/)
    expect(source).not.toMatch(/state\.keyboardReserve/)
    expect(source).not.toMatch(/useKeyboardInset\(\)/)
  })

  it("the Discovery previews smuggled in none of the banned layout tokens", () => {
    // Discovery is plain top-anchored content appended into the existing fragment, and it must stay that
    // way. This asserts the previews exist (so the guard cannot silently pass on a file that lost them)
    // and then re-runs the whole ban list.
    expect(source).toMatch(/export function Discovery\(/)
    expect(source).toMatch(/<DiscoverySection\b/)
    for (const banned of [
      /contentContainerStyle=\{\[/,
      /contentPinned/,
      /bottomAnchored/,
      /flexGrow/,
      /justifyContent: "flex-end"/,
      /useKeyboardInset/,
      /keyboardReserve/,
    ]) {
      expect(source).not.toMatch(banned)
    }
    expect(source).toMatch(/\n\s*<View style=\{styles\.bottomPad\} \/>\n/)
  })
})

/**
 * The resting page previews what is near the viewer in the same rows the results use. The volunteer
 * leaderboard left the search page (it lives on People and behind the hours tab), so no ranking query runs
 * on every search open.
 */
describe("Discovery draws the shared rows, without a leaderboard", () => {
  const source = surfaceSource("search")

  it("renders reports, events and people through the shared row faces", () => {
    expect(source).toMatch(/<ReportHitRow\b/)
    expect(source).toMatch(/<EventHitRow\b/)
    expect(source).toMatch(/<PersonRow\b/)
    expect(source).not.toMatch(/SuggestedPersonCard/)
    expect(source).not.toMatch(/RsvpPill/)
  })

  it("asks for no leaderboard and draws none", () => {
    expect(source).not.toMatch(/useJurisdictionLeaderboard/)
    expect(source).not.toMatch(/DiscoveryLeaderboard/)
    expect(source).not.toMatch(/<LeaderboardRow\b/)
  })

  it("orders the previews reports, events, people", () => {
    const reports = source.indexOf("sections.reports.map")
    const events = source.indexOf("sections.events.map")
    const people = source.indexOf("sections.people.map")
    expect(reports).toBeGreaterThan(-1)
    expect(events).toBeGreaterThan(reports)
    expect(people).toBeGreaterThan(events)
  })
})
