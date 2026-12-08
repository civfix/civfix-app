import { StyleSheet, type TextStyle, type ViewStyle } from "react-native"
import { makeThemedStyles, type ThemedStylesHook } from "../../theme"
import {
  DETAIL_ACTION_RADIUS,
  DETAIL_ACTION_SIZE,
  DETAIL_BACK_SIZE,
  DETAIL_BACK_RADIUS,
} from "../../shell/detailHeader"

const CONFIRM_BUTTON_HEIGHT = 32

// Spelled out because React Native's style types can't be named in this package's emitted declarations.
interface ConvoHeaderStyles {
  convoBar: ViewStyle
  back: ViewStyle
  backPressed: ViewStyle
  identity: ViewStyle
  identityActive: ViewStyle
  convoTitles: ViewStyle
  convoTitle: TextStyle
  convoSub: TextStyle
  menuBtn: ViewStyle
  confirm: ViewStyle
  confirmText: TextStyle
  confirmRow: ViewStyle
  confirmBlock: ViewStyle
  confirmBlockText: TextStyle
  pressed: ViewStyle
}

export const useConvoHeaderStyles: ThemedStylesHook<ConvoHeaderStyles> = makeThemedStyles((t) => ({
  convoBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  back: {
    width: DETAIL_BACK_SIZE,
    height: DETAIL_BACK_SIZE,
    borderRadius: DETAIL_BACK_RADIUS,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surfaceTint,
  },
  backPressed: {
    opacity: 0.6,
    backgroundColor: t.colors.bgAlt,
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
    backgroundColor: t.colors.bgAlt,
  },
  convoTitles: {
    flex: 1,
    minWidth: 0,
  },
  convoTitle: {
    color: t.colors.text,
  },
  convoSub: {
    fontFamily: t.fontFamily.bodyRegular,
  },

  menuBtn: {
    width: DETAIL_ACTION_SIZE,
    height: DETAIL_ACTION_SIZE,
    borderRadius: DETAIL_ACTION_RADIUS,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  confirm: {
    marginTop: t.space["3"],
    backgroundColor: t.colors.bgAlt,
    borderRadius: t.radius.md,
    padding: t.space["3"],
    gap: t.space["3"],
  },
  confirmText: {
    fontFamily: t.fontFamily.bodyRegular,
  },
  confirmRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: t.space["2"],
  },
  confirmBlock: {
    height: CONFIRM_BUTTON_HEIGHT,
    paddingHorizontal: t.space["3"],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.dangerFill,
  },
  confirmBlockText: {
    fontFamily: t.fontFamily.bodySemiBold,
  },
  pressed: {
    opacity: 0.85,
  },
}))
