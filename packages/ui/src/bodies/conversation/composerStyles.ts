import { StyleSheet } from "react-native"
import { makeThemedStyles, inputFocusedStyle } from "../../theme"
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
    borderTopColor: t.colors.separator,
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
    channelPillBar: {
      ...composerBar,
      alignItems: "center",
      gap: t.space["2"],
    },
    channelPillCaption: {
      ...t.type.caption,
      color: t.colors.text3,
      textAlign: "center",
    },
    channelPill: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: t.space["1"],
      alignSelf: "stretch",
      height: 40,
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.fill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.separator,
    },
    channelPillText: {
      ...t.type.headline,
      color: t.colors.text,
    },
    channelPillJoin: {
      backgroundColor: t.colors.action,
      borderColor: t.colors.action,
    },
    channelPillJoinText: {
      ...t.type.headline,
      color: t.colors.onAction,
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
    input: {
      flex: 1,
      minHeight: CONTROL,
      maxHeight: COMPOSER_MAX,
      paddingHorizontal: t.space["3"],
      paddingTop: COMPOSER_VPAD,
      paddingBottom: COMPOSER_VPAD,
      borderRadius: t.radius.md,
      backgroundColor: t.colors.fill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.separator,
      ...t.type.body,
      color: t.colors.text,
    },
    inputFocused: inputFocusedStyle(t, {}),
    sendBtn: roundControl,
    sendBtnActive: {
      backgroundColor: t.colors.action,
      ...t.shadows.pin,
    },
    sendBtnIdle: {
      backgroundColor: t.colors.action,
      opacity: 0.4,
    },
    sendBtnPressed: {
      opacity: 0.9,
      transform: [{ scale: 0.92 }],
    },
    pressed: {
      opacity: 0.85,
    },
  }
})
