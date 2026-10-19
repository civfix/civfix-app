import { StyleSheet } from "react-native"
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

  skeletonName: { marginTop: t.space["3"] },
  skeletonHandle: { marginTop: t.space["2"] },
  skeletonBio: { marginTop: t.space["3"] },
  skeletonBioLast: { marginTop: t.space["2"] },
  skeletonStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: t.space["2"],
    marginTop: t.space["3"],
  },
  skeletonTabs: {
    flexDirection: "row",
    gap: t.space["2"],
    marginTop: t.space["4"],
    marginBottom: t.space["3"],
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
    ...t.type.title2,
    color: t.colors.text,
    textAlign: "center",
  },
  handleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: t.space.hair,
    maxWidth: "100%",
  },
  handle: {
    flexShrink: 1,
    ...t.type.captionStrong,
    color: t.colors.text3,
    textAlign: "center",
  },
  bio: {
    ...t.type.footnote,
    color: t.colors.text2,
    marginTop: t.space["2"],
    textAlign: "center",
    maxWidth: 320,
  },
  affiliation: {
    marginTop: t.space["3"],
    marginHorizontal: t.space["4"],
  },
  socialRow: {
    marginTop: t.space["3"],
    marginHorizontal: t.space["4"],
  },

  donate: {
    marginTop: t.space["4"],
    marginHorizontal: t.space["4"],
  },

  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    marginTop: t.space["4"],
    marginHorizontal: t.space.hair,
  },
  followAction: {
    flex: 1,
  },
  secondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
    height: 42,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.surface,
    borderWidth: 1.5,
    borderColor: t.colors.outline,
  },
  secondaryPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  secondaryText: {
    ...t.type.headline,
    color: t.colors.text,
  },
  blockedLabel: {
    flex: 1,
    ...t.type.footnoteStrong,
    color: t.colors.text2,
  },

  overflowBtn: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.surface,
    borderWidth: 1.5,
    borderColor: t.colors.outline,
  },
  confirmText: {
    ...t.type.footnote,
    color: t.colors.text,
  },

  events: {
    marginTop: t.space["5"],
  },
  eventsLabel: {
    marginBottom: t.space["2"],
  },
  eventsGroupLabel: {
    ...t.type.captionStrong,
    color: t.colors.text3,
    marginTop: t.space["2"],
    marginBottom: t.space["1"],
  },
  mini: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    padding: t.space["2"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    marginBottom: t.space["2"],
  },
  miniPressed: {
    opacity: 0.9,
  },
  miniMeta: {
    flex: 1,
    minWidth: 0,
  },
  miniTitle: {
    ...t.type.footnoteStrong,
    color: t.colors.text,
  },
  miniSubRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: t.space.hair,
  },
  miniSub: {
    flexShrink: 0,
    ...t.type.captionStrong,
    color: t.colors.text3,
  },
  miniSubWhen: {
    flexShrink: 1,
  },
  miniSubDot: {
    marginHorizontal: t.space["1"],
  },

  listContent: {
    paddingBottom: t.space["10"],
  },
  listInset: {
    paddingHorizontal: t.space["4"],
  },
  postsFooter: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["5"],
  },
  postsState: {
    ...t.type.footnote,
    color: t.colors.text3,
    paddingVertical: t.space["2"],
  },
}))
