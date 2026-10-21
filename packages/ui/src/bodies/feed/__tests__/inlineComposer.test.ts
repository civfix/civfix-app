import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { composerEntryFor } from "../inlineComposerModel"

const SRC = readFileSync(new URL("../InlineComposer.tsx", import.meta.url), "utf8")
const FEED = readFileSync(new URL("../../FeedBody.tsx", import.meta.url), "utf8")

describe("the feed's composer launcher", () => {
  it("opens the one composer instead of keeping a second composer kit in the feed", () => {
    expect(SRC).toContain('useNavStore.getState().push({ kind: "composer", ...composerEntryFor(draft) })')
    expect(SRC).not.toContain("TextInput")
    expect(SRC).not.toContain("useSubmitPost")
    expect(SRC).not.toContain("AuthorAsChips")
  })

  it("borrows the composer's own prompt and names itself for assistive tech", () => {
    expect(SRC).toContain('{t("mode.post.placeholder")}')
    expect(SRC).toContain('accessibilityLabel={t("launcher_a11y")}')
    expect(SRC).toContain('accessibilityRole="button"')
  })

  it("is mounted under the feed title on every layout, for a signed-in reader", () => {
    expect(FEED).toContain('import { InlineComposer } from "./feed/InlineComposer"')
    expect(FEED).toContain("{headerModel.showLauncher ? (")
  })

  it("keeps the launcher down to the avatar and the prompt, with no dead Post button", () => {
    expect(SRC).toContain("<Avatar")
    expect(SRC).toContain("size={POST_AVATAR}")
    expect(SRC).not.toContain("<Button")
    expect(SRC).not.toMatch(/submit/i)
    expect(SRC).toMatch(/prompt: \{[^}]*minHeight: MIN_TOUCH_TARGET/)
  })

  it("leaves no in-feed events block behind for the header to grow one back from", () => {
    expect(FEED).not.toContain("YourEventsSection")
    expect(FEED).not.toContain("invalidateMyEventInvites")
  })

  it("re-opens a draft in the mode it was written, not as a new top-level post", () => {
    const reply = {
      mode: "reply",
      replyToPostId: "post-1",
      quotePostId: null,
      attachedEventId: null,
      attachedReportId: null,
    }
    expect(composerEntryFor(reply)).toEqual({ composerMode: "reply", targetPostId: "post-1" })
    expect(
      composerEntryFor({ ...reply, mode: "quote", replyToPostId: null, quotePostId: "post-2" }),
    ).toEqual({ composerMode: "quote", targetPostId: "post-2" })
    expect(composerEntryFor({ ...reply, mode: "post", replyToPostId: null })).toEqual({
      composerMode: "post",
    })
  })
})
