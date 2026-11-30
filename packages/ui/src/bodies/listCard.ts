import { StyleSheet } from "react-native"
import { makeThemedStyles } from "../theme"
import { colorSchemes } from "../theme/schemes"

/**
 * The one list card: an event, a report, a suggested person or a leaderboard place is a white card on the
 * cream ground, as on main, wherever it is listed. Cards stack with one gap; the last one in a list drops it.
 */
export const useListCardStyles = makeThemedStyles((t) => ({
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["3"],
    ...t.shadows.raised,
  },
  // Main's card tint: a hovered or pressed card stays a card instead of turning into the grey row fill.
  active: {
    backgroundColor: colorSchemes[t.scheme].neutral.cardTint,
    borderColor: t.colors.outline,
  },
  gap: {
    marginBottom: t.space["3"],
  },
}))
