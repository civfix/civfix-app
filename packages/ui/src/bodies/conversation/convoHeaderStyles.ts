import { makeThemedStyles, MIN_TOUCH_TARGET } from "../../theme"

export const useConvoHeaderStyles = makeThemedStyles((t) => ({
  // The 44pt back and menu boxes overhang the gutter so their glyphs sit on it, as in ScreenHeader.
  convoBar: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: MIN_TOUCH_TARGET,
    gap: t.space["1"],
    marginHorizontal: -t.space["3"],
  },
  convoBarExpanded: {
    gap: t.space["1"],
  },
  identity: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["1"],
    paddingHorizontal: t.space["1"],
    borderRadius: t.radius.sm,
  },
  identityActive: {
    backgroundColor: t.colors.fill,
  },
  convoTitles: {
    flex: 1,
    minWidth: 0,
  },
  convoTitle: {
    color: t.colors.text,
  },
}))
