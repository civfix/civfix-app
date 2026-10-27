import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { sliceBetween } from "../../__tests__/sourceGuards"
import type { TFunction } from "i18next"
import {
  buildFeedHeaderModel,
  feedFooterState,
  feedViewState,
} from "../feedModel"

const EN: Record<string, string> = {
  "feed.title": "Your Feed",
}

const t = ((key: string) => {
  const resolved = EN[key]
  if (resolved == null) throw new Error(`missing translation: ${key}`)
  return resolved
}) as unknown as TFunction

describe("FeedBody feed model", () => {
  it("titles the root from the catalog and offers a composer only to a signed-in reader", () => {
    expect(buildFeedHeaderModel({ isAuthenticated: true, layout: "compact" }, t)).toEqual({
      title: "Your Feed",
      showComposer: true,
      showInlineComposer: false,
    })
    for (const layout of ["compact", "expanded"] as const) {
      const model = buildFeedHeaderModel({ isAuthenticated: false, layout }, t)
      expect(model.showComposer).toBe(false)
      expect(model.showInlineComposer).toBe(false)
    }
  })

  it("swaps the header glyph for the inline card when the shell is expanded", () => {
    expect(buildFeedHeaderModel({ isAuthenticated: true, layout: "expanded" }, t)).toEqual({
      title: "Your Feed",
      showComposer: false,
      showInlineComposer: true,
    })
  })

  it("draws rows at once: no entrance stagger on the list or its header", () => {
    const feed = readFileSync(new URL("../FeedBody.tsx", import.meta.url), "utf8")
    expect(feed).not.toContain("useEntranceAnimation")
    expect(feed).not.toContain("Animated")
  })

  it("derives loading, error, empty, and loaded states without hiding loaded posts", () => {
    expect(feedViewState({ isLoading: true, isError: false, postCount: 0 })).toBe("loading")
    expect(feedViewState({ isLoading: false, isError: true, postCount: 0 })).toBe("error")
    expect(feedViewState({ isLoading: false, isError: false, postCount: 0 })).toBe("empty")
    expect(feedViewState({ isLoading: true, isError: false, postCount: 2 })).toBe("loaded")
  })
})

describe("the feed's ways in to writing", () => {
  const FEED_SOURCE = readFileSync(new URL("../FeedBody.tsx", import.meta.url), "utf8")

  it("is the header's '+' on a phone and the inline card on the expanded shell", () => {
    expect(FEED_SOURCE).toContain(
      '<HeaderIconButton icon="Plus" label={composeLabel} onPress={openComposer} />',
    )
    expect(FEED_SOURCE).toContain("{headerModel.showComposer ? (")
    expect(FEED_SOURCE).toContain("{headerModel.showInlineComposer ? (")
    expect(FEED_SOURCE).toContain("minHeight: HEADER_CONTROL_SIZE")
  })
})

describe("the inbox header's compose control", () => {
  const INBOX_SOURCE = readFileSync(new URL("../MessagingListBody.tsx", import.meta.url), "utf8")

  it("is the shared header icon button, not a bespoke pill", () => {
    expect(INBOX_SOURCE).toContain('import { HeaderIconButton } from "./HeaderIconButton"')
    expect(INBOX_SOURCE).toContain('<HeaderIconButton icon="SquarePen"')
    expect(INBOX_SOURCE).not.toContain("composeBtn")
  })

  it("keeps the new-message label behind the glyph", () => {
    expect(INBOX_SOURCE).toContain('label={t("new_menu.a11y")}')
  })

  it("sits immediately LEFT of the profile button", () => {
    const row = sliceBetween(INBOX_SOURCE, "<View style={styles.headerActions}>", "</View>")
    expect(row).toContain("<ComposeButton />")
    expect(row).toContain("<HeaderProfileButton />")
    expect(row.indexOf("<ComposeButton />")).toBeLessThan(row.indexOf("<HeaderProfileButton />"))
  })
})

describe("the feed's timeline is unfiltered", () => {
  const SRC = readFileSync(new URL("../FeedBody.tsx", import.meta.url), "utf8")
  const MODEL = readFileSync(new URL("../feedModel.ts", import.meta.url), "utf8")

  it("draws no tablist, and asks the hook for the default feed", () => {
    expect(SRC).not.toContain('accessibilityRole="tablist"')
    expect(SRC).not.toContain("FeedFilterChip")
    expect(SRC).not.toContain("styles.filter")
    expect(SRC).toContain("const feed = useHomeFeed()")
  })

  it("leaves no filter model behind for a chip row to be rebuilt from", () => {
    for (const gone of ["FEED_FILTER_OPTIONS", "buildFeedFilterModels", "nextFeedFilter"]) {
      expect(MODEL, `${gone} still exists - the chip row can grow back from it`).not.toContain(gone)
      expect(SRC).not.toContain(gone)
    }
  })

  it("carries no orphaned filter copy in any of the four catalogs", () => {
    for (const locale of ["en", "es", "de", "ko"]) {
      const catalog = JSON.parse(
        readFileSync(new URL(`../../i18n/locales/${locale}/home-feed.json`, import.meta.url), "utf8"),
      ) as { feed: { title: string; filter?: unknown } }
      expect(catalog.feed.filter, `${locale} still ships feed.filter`).toBeUndefined()
      expect(typeof catalog.feed.title).toBe("string")
    }
  })
})

describe("the tab-root title is a heading", () => {
  const SRC = readFileSync(new URL("../FeedBody.tsx", import.meta.url), "utf8")

  it("names itself the way the other five view roots do", () => {
    expect(SRC).toMatch(/<Text variant="title1"[^>]*accessibilityRole="header">/)
  })
})

describe("the card's timeline has no scrollbar, and a fade instead", () => {
  const SRC = readFileSync(new URL("../FeedBody.tsx", import.meta.url), "utf8")

  it("never asks for a scroll indicator on either surface", () => {
    expect(SRC).toContain("showsVerticalScrollIndicator={false}")
    expect(SRC).not.toContain("scrollbarWidth")
  })

  it("terminates the list with a gradient that cannot itself become a false affordance", () => {
    expect(SRC).toContain("linear-gradient(to bottom")
    expect(SRC).toMatch(/<View pointerEvents="none" style=\{fadeStyle\}/)
    expect(SRC).toMatch(/const fadeStyle = useMemo\(\s*\(\) => \[styles\.scrollFade/)
    expect(SRC).toContain("{ bottom: promoHeight }")
    expect(SRC).toContain(
      '{isExpanded && IS_WEB ? <View pointerEvents="none" style={fadeStyle} /> : null}',
    )
    expect(SRC).not.toContain("if (!isExpanded || !IS_WEB) return list")
  })
})

describe("the new-posts pill overlays the list on every surface", () => {
  const SRC = readFileSync(new URL("../FeedBody.tsx", import.meta.url), "utf8")

  it("hosts the list in the one relative wrapper the pill needs, on both platforms", () => {
    expect(SRC).toContain("<View style={styles.scrollHost}>")
    expect(SRC).toContain("<NewPostsPill count={pendingNewPosts} onPress={showNewPosts} />")
  })

  it("tapping it scrolls to top, refetches the ranked first page, and clears the count", () => {
    expect(SRC).toMatch(
      /const showNewPosts = useCallback\(\(\) => \{\s*useFeedScrollTopStore\.getState\(\)\.requestScrollTop\(\)\s*void refetch\(\)\s*useFeedLiveStore\.getState\(\)\.clearNewPosts\(\)\s*\}, \[refetch\]\)/,
    )
  })

  it("pull-to-refresh also clears the pending count", () => {
    expect(SRC).toMatch(/setRefreshing\(true\)\s*useFeedLiveStore\.getState\(\)\.clearNewPosts\(\)/)
  })

  it("scrolling back to the top clears the pill without a surprise refetch", () => {
    expect(SRC).toContain("onScroll={onListScroll}")
    expect(SRC).toContain("clearsPendingAtOffset(event.nativeEvent.contentOffset.y")
    expect(SRC).not.toMatch(/onListScroll[\s\S]{0,200}?refetch/)
  })

  it("keeps the feed exactly in server rank order, de-duplicated by id only", () => {
    expect(SRC).toContain("dedupeById(feed.data?.pages.flatMap((page) => page.items) ?? [])")
    expect(SRC).not.toMatch(/posts\s*\.\s*sort|\.toSorted\(/)
  })
})

describe("the feed footer after a failed page", () => {
  const loaded = { state: "loaded" as const, isFetchingNextPage: false, isFetchNextPageError: false, hasNextPage: true }

  it("offers a retry when the next page failed, instead of rendering nothing", () => {
    expect(feedFooterState({ ...loaded, isFetchNextPageError: true })).toBe("load-more-failed")
  })

  it("shows the skeleton while a retry is in flight and the caught-up line only at the end", () => {
    expect(feedFooterState({ ...loaded, isFetchNextPageError: true, isFetchingNextPage: true })).toBe("loading-more")
    expect(feedFooterState({ ...loaded, hasNextPage: false })).toBe("caught-up")
    expect(feedFooterState(loaded)).toBe("idle")
    expect(feedFooterState({ ...loaded, state: "loading", isFetchNextPageError: true })).toBe("idle")
  })

  it("wires the retry to the same in-flight-safe pager the list uses", () => {
    const source = readFileSync(new URL("../FeedBody.tsx", import.meta.url), "utf8")
    const footer = sliceBetween(source, "const footer = useMemo(", "const contentStyle")
    expect(footer).toContain('footerState === "load-more-failed"')
    expect(footer).toContain('title={t("feed.load_more_error")}')
    expect(footer).toContain("onRetry={loadMore}")
    expect(source).toContain("isFetchNextPageError: feed.isFetchNextPageError")
  })
})
