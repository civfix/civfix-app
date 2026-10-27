import { makeThemedStyles } from "../../theme"

export const PERSON_HERO_AVATAR = 72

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
  hero: {
    alignItems: "center",
    paddingTop: t.space["2"],
    paddingBottom: t.space["1"],
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
    marginTop: t.space["3"],
    maxWidth: "100%",
  },
  name: {
    flexShrink: 1,
    color: t.colors.text,
    textAlign: "center",
  },
  handle: {
    marginTop: t.space.hair,
    color: t.colors.text3,
    textAlign: "center",
    maxWidth: "100%",
  },
  bio: {
    marginTop: t.space["2"],
    maxWidth: 320,
  },
  bioText: {
    ...t.type.footnote,
    color: t.colors.text2,
    textAlign: "center",
  },
  affiliation: {
    marginTop: t.space["3"],
  },
  socialRow: {
    marginTop: t.space["3"],
    justifyContent: "center",
  },
  donate: {
    marginTop: t.space["4"],
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginTop: t.space["4"],
  },
  action: {
    flex: 1,
  },
  blockedText: {
    flex: 1,
  },
  skeletonName: { marginTop: t.space["3"] },
  skeletonHandle: { marginTop: t.space["2"] },
  skeletonBio: { marginTop: t.space["2"] },
  skeletonStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: t.space["2"],
    marginTop: t.space["3"],
  },
  skeletonTabs: {
    marginTop: t.space["5"],
    marginBottom: t.space["4"],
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
