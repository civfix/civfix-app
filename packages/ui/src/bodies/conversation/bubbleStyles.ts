import { Platform, StyleSheet } from "react-native"
import { makeThemedStyles } from "../../theme"
import { AVATAR_SIZE } from "../../primitives/PersonRow"

const AVATAR_INLINE = AVATAR_SIZE.inline
/** Drawn 28pt; the web-only hover controls sit beside a bubble, where a pointer reaches them. */
const HOVER_BUTTON = 28

export const useBubbleStyles = makeThemedStyles((t) => {
  const mutedPill = {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
  } as const
  const mutedPillText = {
    fontStyle: "italic",
    ...t.type.footnote,
    color: t.colors.text3,
  } as const
  const metaText = {
    ...t.type.caption,
    color: t.colors.text2,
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
      color: t.colors.text2,
      marginLeft: t.space["3"],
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
    bubbleEditing: {
      borderWidth: 2,
      borderColor: t.colors.outline,
      paddingHorizontal: t.space["3"] - 2,
      paddingVertical: t.space["2"] - 2,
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
    // A link or a resolved @mention is underlined (DECISIONS: an inline link is underlined), at body
    // weight, in the link colour on their bubble and the bubble's own ink on mine.
    mentionToken: {
      color: t.colors.actionText,
      textDecorationLine: "underline",
    },
    mentionTokenMine: {
      color: t.colors.onAction,
      textDecorationLine: "underline",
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

    // Capped to the bubble's column: a one-line excerpt (a reply quote) is as wide as its whole text at
    // min-content, which would otherwise size the row past the 80% cap and the screen edge.
    bubbleRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      position: "relative",
      maxWidth: "100%",
    },
    // Beside the bubble, outside its width: hidden hover buttons must not narrow the text column on a
    // touch browser, where they never show.
    hoverActions: {
      position: "absolute",
      bottom: 0,
      flexDirection: "row",
      gap: t.space["1"],
    },
    hoverActionsMine: {
      right: "100%",
      marginRight: t.space["1"],
    },
    hoverActionsTheirs: {
      left: "100%",
      marginLeft: t.space["1"],
    },
    withAvatar: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: t.space["2"],
      maxWidth: "100%",
    },
    avatarSlot: {
      width: AVATAR_INLINE,
      flexShrink: 0,
    },
    withAvatarBody: {
      flexShrink: 1,
      minWidth: 0,
      alignItems: "flex-start",
    },
    hoverActionBtn: {
      width: HOVER_BUTTON,
      height: HOVER_BUTTON,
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

    // Day and time breaks are a line of type in the transcript, not a chip.
    sepRow: {
      alignSelf: "center",
      marginTop: t.space["4"],
      marginBottom: t.space["2"],
    },
    sepText: {
      ...t.type.captionStrong,
      color: t.colors.text2,
      textAlign: "center",
    },

    forwardPill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: t.space["1"],
      marginLeft: t.space["3"],
      marginBottom: t.space.hair,
    },
    forwardPillText: {
      ...t.type.captionStrong,
      color: t.colors.text2,
    },
    srOnly: {
      position: "absolute",
      width: 1,
      height: 1,
      overflow: "hidden",
      opacity: 0,
    },
    pressed: {
      opacity: 0.85,
    },
  }
})
