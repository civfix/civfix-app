import { StyleSheet } from "react-native"
import { makeThemedStyles } from "../../theme"
import { DETAIL_BACK_SIZE, DETAIL_BACK_RADIUS, detailTitleStyle } from "../../shell/detailHeader"
import { pillButton } from "./styleParts"

export const useConvoHeaderStyles = makeThemedStyles((t) => ({
  convoBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  back: {
    width: DETAIL_BACK_SIZE,
    height: DETAIL_BACK_SIZE,
    borderRadius: DETAIL_BACK_RADIUS,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.fill,
  },
  backPressed: {
    opacity: 0.6,
    backgroundColor: t.colors.fill,
  },
  convoTitles: {
    flex: 1,
    minWidth: 0,
  },
  convoTitle: {
    ...detailTitleStyle(t),
  },
  convoTitleExpanded: {
    ...t.type.body,
  },
  avatarTap: {
    borderRadius: t.radius.lg,
  },
  convoSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    marginTop: t.space.hair,
    borderRadius: t.radius.xs,
  },
  convoSubPressed: {
    opacity: 0.6,
  },
  convoSub: {
    ...t.type.caption,
    color: t.colors.text3,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
  },

  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: t.radius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -t.space["2"],
    flexShrink: 0,
  },

  confirm: {
    marginTop: t.space["3"],
    backgroundColor: t.colors.fill,
    borderRadius: t.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    padding: t.space["3"],
    gap: t.space["2"],
  },
  confirmText: {
    ...t.type.footnote,
    color: t.colors.text,
  },
  confirmRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: t.space["2"],
  },
  confirmCancel: pillButton(t),
  confirmCancelText: {
    ...t.type.footnoteStrong,
    color: t.colors.text2,
  },
  confirmBlock: {
    ...pillButton(t),
    backgroundColor: t.colors.danger,
  },
  confirmBlockText: {
    ...t.type.footnoteStrong,
    color: t.colors.onAction,
  },
  pressed: {
    opacity: 0.85,
  },
}))
