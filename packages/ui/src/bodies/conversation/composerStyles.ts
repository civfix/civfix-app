import { StyleSheet } from "react-native"
import { makeThemedStyles, inputFocusedStyle, PRESSED_OPACITY } from "../../theme"
import { COMPOSER_MAX, CONTROL } from "./styleParts"

const CONTROL_RADIUS = CONTROL / 2
const COMPOSER_LINE = 20
const COMPOSER_VPAD = (CONTROL - COMPOSER_LINE - StyleSheet.hairlineWidth * 2) / 2

export const useComposerStyles = makeThemedStyles((t) => {
  const composerBar = {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["3"],
    backgroundColor: t.colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.border,
  } as const
  const inlineRow = {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginBottom: t.space["2"],
  } as const
  const roundControl = {
    width: CONTROL,
    height: CONTROL,
    borderRadius: CONTROL_RADIUS,
    alignItems: "center",
    justifyContent: "center",
  } as const
  return {
    composer: composerBar,
    channelBar: {
      ...composerBar,
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["3"],
    },
    channelCaption: {
      flex: 1,
      minWidth: 0,
      fontFamily: t.fontFamily.bodyRegular,
    },
    composerField: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: t.space["2"],
    },
    mentionTray: {
      marginBottom: t.space["1"],
    },
    composerThumbs: {
      marginBottom: t.space["2"],
    },
    composerAttachError: inlineRow,
    composerAttachErrorText: { flexShrink: 1 },
    composerNotice: inlineRow,
    iconBtn: roundControl,
    iconBtnDisabled: {
      opacity: 0.4,
    },
    composerFieldDisabled: {
      opacity: 0.4,
    },
    input: {
      flex: 1,
      minHeight: CONTROL,
      maxHeight: COMPOSER_MAX,
      paddingHorizontal: t.space["4"],
      paddingTop: COMPOSER_VPAD,
      paddingBottom: COMPOSER_VPAD,
      borderRadius: CONTROL_RADIUS,
      backgroundColor: t.colors.bgAlt,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.border,
      fontFamily: t.fontFamily.bodyRegular,
      fontSize: t.fontSize["15"],
      lineHeight: COMPOSER_LINE,
      color: t.colors.text,
    },
    inputFocused: inputFocusedStyle(t, {}),
    sendBtn: roundControl,
    sendBtnActive: {
      backgroundColor: t.colors.accent,
    },
    // Nothing to send yet: a quiet disc, not a faded copy of the action colour.
    sendBtnIdle: {
      backgroundColor: t.colors.bgAlt,
    },
    sendBtnPressed: {
      opacity: PRESSED_OPACITY,
    },
    pressed: {
      opacity: 0.85,
    },
  }
})
