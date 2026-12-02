import { StyleSheet } from "react-native"
import { makeThemedStyles } from "../theme"
import { SEARCH_RESULT_CARD_LAYOUT } from "./search/searchResultsModel"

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
  active: {
    backgroundColor: t.colors.surfaceTint,
    borderColor: t.colors.borderStrong,
  },
  gap: {
    marginBottom: t.space["3"],
  },
}))
