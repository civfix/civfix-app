import { Platform, StyleSheet } from "react-native"
import { makeThemedStyles, hitSlopToTarget, MIN_TOUCH_TARGET, inputFocusedStyle } from "../../theme"
import { HEADER_CONTROL_SIZE } from "../../primitives/headerControls"
import { tabRootTitleStyle } from "../../shell/detailHeader"

const FIELD_CLEAR_SIZE = 22
const PERSON_CARD_WIDTH = 140
const PERSON_CARD_WIDTH_EXPANDED = 116
export const FIELD_CLEAR_HIT_SLOP = {
  top: hitSlopToTarget(FIELD_CLEAR_SIZE),
  bottom: hitSlopToTarget(FIELD_CLEAR_SIZE),
  left: hitSlopToTarget(FIELD_CLEAR_SIZE),
  right: hitSlopToTarget(FIELD_CLEAR_SIZE),
}

export const useSearchStyles = makeThemedStyles((t) => ({
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
  },
  expandedRoot: { flex: 1 },
  expandedHead: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["3"],
    gap: t.space["3"],
    ...(Platform.OS === "web"
      ? { borderBottomWidth: 1, borderBottomColor: t.colors.separator }
      : { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.colors.separator }),
  },
  tabRootRow: { flexDirection: "row", alignItems: "center", minHeight: MIN_TOUCH_TARGET },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.md,
    backgroundColor: t.colors.fill,
  },
  fieldFocused: inputFocusedStyle(t),
  fieldInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    ...t.type.body,
    color: t.colors.text,
  },
  fieldClear: {
    width: FIELD_CLEAR_SIZE,
    height: FIELD_CLEAR_SIZE,
    borderRadius: FIELD_CLEAR_SIZE / 2,
    backgroundColor: t.colors.separator,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  fieldClearPressed: { backgroundColor: t.colors.outline },

  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: t.space["5"],
    minHeight: HEADER_CONTROL_SIZE,
  },
  title: {
    color: t.colors.text,
    ...t.type.title1,
  },
  titleTabRoot: tabRootTitleStyle(t),
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: t.space["2"],
    minHeight: MIN_TOUCH_TARGET,
    marginBottom: t.space["2"],
  },
  sectionTitle: {
    flexShrink: 1,
    color: t.colors.text,
  },
  laterSection: {
    marginTop: t.space["6"],
  },
  personRail: { marginHorizontal: -t.space["4"] },
  // The rail's vertical padding leaves the cards' shadow room the horizontal scroller would clip.
  personRailContent: {
    gap: t.space["3"],
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["1"],
  },
  personCard: {
    alignItems: "center",
    width: PERSON_CARD_WIDTH,
    paddingHorizontal: t.space["3"],
  },
  personCardExpanded: { width: PERSON_CARD_WIDTH_EXPANDED },
  personTap: {
    alignItems: "center",
    alignSelf: "stretch",
    marginBottom: t.space["3"],
    borderRadius: t.radius.md,
  },
  personName: {
    color: t.colors.text,
    marginTop: t.space["2"],
    maxWidth: "100%",
  },
  personHandle: {
    color: t.colors.text3,
    maxWidth: "100%",
  },
  pressed: { opacity: 0.64 },
  leaderboardSub: {
    color: t.colors.text2,
    marginTop: -t.space["1"],
    marginBottom: t.space["3"],
  },
  leaderCard: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    overflow: "hidden",
  },
  recents: {
    borderTopColor: t.colors.separator,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  recentRow: {
    alignItems: "center",
    borderBottomColor: t.colors.separator,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: t.space["3"],
    minHeight: MIN_TOUCH_TARGET,
  },
  recentRowActive: { backgroundColor: t.colors.fill },
  recentLabel: {
    color: t.colors.text,
    flex: 1,
  },
  emptyRecents: {
    color: t.colors.text2,
    paddingVertical: t.space["2"],
  },
  surfaceBreak: { height: t.space["6"] },
  bottomPad: { height: t.space["8"] },
}))
