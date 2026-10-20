import type { TFunction } from "i18next"

export type FeedViewState = "loading" | "error" | "empty" | "loaded"

export const POST_LIST_END_REACHED_THRESHOLD = 0.6

export function buildFeedHeaderModel({ isAuthenticated }: { isAuthenticated: boolean }, t: TFunction) {
  return {
    title: t("feed.title"),
    /** One way in to writing a post on both layouts: the launcher row, never a bare "+" in the header. */
    showLauncher: isAuthenticated,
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
