import type { TFunction } from "i18next"
import type { LayoutMode } from "../nav"

export type FeedViewState = "loading" | "error" | "empty" | "loaded"

export const POST_LIST_END_REACHED_THRESHOLD = 0.6

/**
 * A phone writes a post from the header's "+", which opens the composer page; the desktop panel has the
 * room to write it in place.
 */
export function buildFeedHeaderModel(
  { isAuthenticated, layout }: { isAuthenticated: boolean; layout: LayoutMode },
  t: TFunction,
) {
  return {
    title: t("feed.title"),
    showComposer: isAuthenticated && layout === "compact",
    showInlineComposer: isAuthenticated && layout === "expanded",
  }
}

export function feedViewState({
  isLoading,
  isError,
  postCount,
}: {
  isLoading: boolean
  isError: boolean
  postCount: number
}): FeedViewState {
  if (postCount > 0) return "loaded"
  if (isLoading) return "loading"
  if (isError) return "error"
  return "empty"
}

export type FeedFooterState = "loading-more" | "load-more-failed" | "caught-up" | "idle"

/**
 * A failed `fetchNextPage` leaves `hasNextPage` true and the list length unchanged, so FlatList never fires
 * `onEndReached` again; the footer needs its own failed state or the feed silently stops.
 */
export function feedFooterState({
  state,
  isFetchingNextPage,
  isFetchNextPageError,
  hasNextPage,
}: {
  state: FeedViewState
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  hasNextPage: boolean
}): FeedFooterState {
  if (state !== "loaded") return "idle"
  if (isFetchingNextPage) return "loading-more"
  if (isFetchNextPageError) return "load-more-failed"
  if (!hasNextPage) return "caught-up"
  return "idle"
}
