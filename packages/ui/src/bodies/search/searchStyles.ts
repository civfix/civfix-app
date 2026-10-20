import { Platform, StyleSheet } from "react-native"
import { makeThemedStyles, hitSlopToTarget, MIN_TOUCH_TARGET, inputFocusedStyle } from "../../theme"
import { HEADER_CONTROL_SIZE } from "../../primitives/headerControls"
import { tabRootTitleStyle } from "../../shell/detailHeader"

const FIELD_CLEAR_SIZE = 22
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
    backgroundColor: t.colors.surface,
    ...(Platform.OS === "web"
      ? { borderWidth: 1, borderColor: t.colors.separator }
      : { borderWidth: StyleSheet.hairlineWidth, borderColor: t.colors.separator }),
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
    backgroundColor: t.colors.fill,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  fieldClearPressed: { backgroundColor: t.colors.separator },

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
  discoveryHeader: {
    minHeight: MIN_TOUCH_TARGET,
    marginBottom: 0,
  },
  laterSection: {
    marginTop: t.space["6"],
  },
  recentRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: t.space["3"],
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: t.space["2"],
    marginHorizontal: -t.space["2"],
    borderRadius: t.radius.sm,
  },
  recentDivider: {
    borderBottomColor: t.colors.separator,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
