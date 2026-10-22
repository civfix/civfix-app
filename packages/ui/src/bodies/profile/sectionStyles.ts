import { makeThemedStyles } from "../../theme"

export const useSectionStyles = makeThemedStyles((t) => ({
  sectionGap: {
    marginTop: t.space["6"],
  },
  subhead: {
    marginTop: t.space["4"],
  },
  empty: {
    ...t.type.footnote,
    color: t.colors.text3,
    paddingVertical: t.space["3"],
    paddingHorizontal: t.space.hair,
  },
  loadMore: {
    alignSelf: "center",
    marginTop: t.space["3"],
    paddingVertical: t.space["2"],
    paddingHorizontal: t.space["5"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
  },
  loadMorePressed: {
    opacity: 0.8,
  },
  loadMoreText: {
    ...t.type.footnoteStrong,
    color: t.colors.text2,
  },
  loadMoreAccentText: {
    ...t.type.footnoteStrong,
    color: t.colors.actionText,
  },
  loadMoreError: {
    ...t.type.footnote,
    color: t.colors.danger,
    paddingVertical: t.space["3"],
    paddingHorizontal: t.space.hair,
  },
}))
