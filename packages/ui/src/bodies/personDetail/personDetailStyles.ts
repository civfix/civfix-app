import { makeThemedStyles } from "../../theme"

export const usePersonDetailStyles = makeThemedStyles((t) => ({
  root: {
    flex: 1,
    backgroundColor: t.colors.bg,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["10"],
  },
  stateFill: {
    flex: 1,
  },
  confirmText: {
    ...t.type.footnote,
    color: t.colors.text,
  },
  listContent: {
    paddingBottom: t.space["10"],
  },
  listInset: {
    paddingHorizontal: t.space["4"],
  },
  postsFooter: {
    alignItems: "center",
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["5"],
  },
}))
