import { StyleSheet } from "react-native"
import { makeThemedStyles } from "../theme"
import { SEARCH_RESULT_CARD_LAYOUT } from "./search/searchResultsModel"

/**
 * The one list card: a report or event listed on its own is a white card on the cream ground. Cards stack
 * with one gap; the last one in a list drops it.
 */
export const useListCardStyles = makeThemedStyles((t) => ({
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: SEARCH_RESULT_CARD_LAYOUT.radius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.border,
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["3"],
    ...t.shadows.s1,
  },
  // A hovered or pressed card keeps its frame and takes the card tint instead of the grey row fill.
  active: {
    backgroundColor: t.colors.surfaceTint,
    borderColor: t.colors.borderStrong,
  },
  gap: {
    marginBottom: t.space["3"],
  },
}))
