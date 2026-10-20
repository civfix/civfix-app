import { Platform, StyleSheet } from "react-native"
import { makeThemedStyles } from "../../theme"

export const useBubbleStyles = makeThemedStyles((t) => {
  const mutedPill = {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  } as const
  const mutedPillText = {
    fontStyle: "italic",
    ...t.type.footnote,
    color: t.colors.text3,
  } as const
  const metaText = {
    ...t.type.caption,
    color: t.colors.text3,
    marginTop: t.space["1"],
    marginHorizontal: t.space["1"],
  } as const
  return {
    flashOverlayBubble: {
      borderRadius: t.radius.lg,
    },
    flashOverlayRounded: {
      borderRadius: t.radius.md,
    },
    flashOverlayCard: {
      borderRadius: t.radius.lg,
    },
    flashOverlayTheirs: {
      backgroundColor: t.colors.action,
    },
    flashOverlayMine: {
      backgroundColor: t.colors.onAction,
    },

    bubbleWrap: {
      maxWidth: "80%",
      marginVertical: t.space.hair,
      position: "relative",
    },
    bubbleWrapMine: {
      alignSelf: "flex-end",
      alignItems: "flex-end",
    },
    bubbleWrapTheirs: {
      alignSelf: "flex-start",
      alignItems: "flex-start",
    },
    bubbleWrapGroupStart: {
      marginTop: t.space["3"],
    },
    swipeReplyHint: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      justifyContent: "center",
    },
    swipeShift: {
      alignSelf: "stretch",
    },
    swipeShiftMine: {
      alignItems: "flex-end",
    },
    swipeShiftTheirs: {
      alignItems: "flex-start",
    },
    who: {
      ...t.type.captionStrong,
      marginLeft: t.space["1"],
      marginBottom: t.space.hair,
    },
    whoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["1"],
      maxWidth: "100%",
      marginBottom: t.space.hair,
    },
    whoBadged: {
      flexShrink: 1,
      marginBottom: 0,
    },
    bubble: {
      // The bubble sits in a row (the swipe-to-reply shift); RN-web views default to flexShrink 0, so without
      // this a bubble takes its text's one-line width and runs past the 80% cap and the screen edge.
      flexShrink: 1,
      minWidth: 0,
      paddingHorizontal: t.space["3"],
      paddingVertical: t.space["2"],
      borderRadius: t.radius.lg,
    },
    bubbleMine: {
      backgroundColor: t.colors.action,
      borderBottomRightRadius: t.radius.xs,
    },
    bubbleTheirs: {
      backgroundColor: t.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.separator,
      borderBottomLeftRadius: t.radius.xs,
    },
    bubbleBare: {
      paddingHorizontal: 0,
      paddingVertical: 0,
      borderRadius: t.radius.lg,
    },
    bubbleFailed: {
      backgroundColor: t.colors.danger,
    },
    bubbleBody: {
      ...t.type.body,
      // A pasted URL has no break opportunity, so it would still overflow a capped bubble.
      ...(Platform.OS === "web" ? ({ overflowWrap: "anywhere", wordBreak: "break-word" } as object) : null),
    },
    bubbleBodyMine: {
      color: t.colors.onAction,
    },
    bubbleBodyTheirs: {
      color: t.colors.text,
    },
    mentionToken: {
      fontFamily: t.fontFamily.bodySemiBold,
      color: t.colors.text,
    },
    mentionTokenMine: {
      fontFamily: t.fontFamily.bodyBold,
      color: t.colors.onAction,
    },
    attachments: {
      gap: t.space["1"],
      marginTop: t.space["1"],
      maxWidth: 240,
    },
    attachmentsMine: {
      alignSelf: "flex-end",
      alignItems: "flex-end",
    },
    attachmentsTheirs: {
      alignSelf: "flex-start",
      alignItems: "flex-start",
    },
    attachmentWrap: {
      position: "relative",
      width: 220,
      maxWidth: "100%",
    },
    attachmentTap: {
      borderRadius: t.radius.md,
    },
    attachment: {
      width: "100%",
      height: 165,
    },
    photoReportBtn: {
      position: "absolute",
      top: t.space["1"],
      right: t.space["1"],
      width: 26,
      height: 26,
      borderRadius: t.radius.pill,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: t.colors.scrim,
    },
    photoReportBtnHovered: {
      opacity: 0.8,
    },

    typingBubble: {
      paddingVertical: t.space["3"],
      paddingHorizontal: t.space["4"],
    },
    typingDots: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["1"],
      height: 8,
    },
    typingDot: {
      width: 7,
      height: 7,
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.text3,
    },

    bubbleRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: t.space["1"],
    },
    hoverActionBtn: {
      width: 22,
      height: 22,
      borderRadius: t.radius.pill,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: t.space.hair,
    },

    mutedPill,
    mutedPillText,

    metaLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["1"],
    },
    editedText: {
      fontFamily: t.fontFamily.bodyRegular,
      ...metaText,
    },
    timeText: {
      fontFamily: t.fontFamily.bodySemiBold,
      ...metaText,
    },
    statusLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["1"],
      marginTop: t.space["1"],
      marginHorizontal: t.space["1"],
    },
    failedText: {
      color: t.colors.danger,
    },

    sepRow: {
      alignSelf: "center",
      marginVertical: t.space["2"],
      paddingHorizontal: t.space["2"],
      paddingVertical: t.space["1"],
      borderRadius: t.radius.sm,
      backgroundColor: t.colors.fill,
    },
    sepText: {
      ...t.type.captionStrong,
      color: t.colors.text3,
    },

    forwardPill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: t.space["1"],
      paddingHorizontal: t.space["2"],
      paddingVertical: t.space["1"],
      marginBottom: t.space.hair,
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.fill,
    },
    forwardPillText: {
      ...t.type.captionStrong,
      color: t.colors.action,
    },
    pressed: {
      opacity: 0.85,
    },
  }
})
