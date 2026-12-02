import { StyleSheet } from "react-native"
import { makeThemedStyles } from "../../theme"

/** The sender's face beside the last message of their run in a room with several people. */
export const RUN_AVATAR_SIZE = 24

const BUBBLE_RADIUS = 18
const BUBBLE_LINE = 21
const EDITING_RING = 2

export const useBubbleStyles = makeThemedStyles((t) => {
  const mutedPill = {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
    borderRadius: BUBBLE_RADIUS,
    backgroundColor: t.colors.bgAlt,
  } as const
  const mutedPillText = {
    fontFamily: t.fontFamily.bodyRegular,
    fontStyle: "italic",
    fontSize: t.fontSize["13"],
    color: t.colors.textSubtle,
  } as const
  const metaText = {
    fontFamily: t.fontFamily.bodyRegular,
    fontSize: t.fontSize["12"],
    color: t.colors.textMuted,
    marginTop: t.space["1"],
    marginHorizontal: t.space["1"],
  } as const
  const captionStrong = {
    fontFamily: t.fontFamily.bodySemiBold,
    fontSize: t.fontSize["12"],
    color: t.colors.textMuted,
  } as const
  return {
    flashOverlayBubble: {
      borderRadius: BUBBLE_RADIUS,
    },
    flashOverlayRounded: {
      borderRadius: t.radius.md,
    },
    flashOverlayCard: {
      borderRadius: t.radius.lg,
    },
    flashOverlayTheirs: {
      backgroundColor: t.colors.accent,
    },
    flashOverlayMine: {
      backgroundColor: t.colors.onAccent,
    },

    bubbleWrap: {
      maxWidth: "80%",
      marginVertical: 2,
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
      ...captionStrong,
      marginLeft: t.space["3"],
      marginBottom: 2,
    },
    whoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["1"],
      maxWidth: "100%",
      marginBottom: 2,
    },
    whoBadged: {
      flexShrink: 1,
      marginBottom: 0,
    },
    bubble: {
      paddingHorizontal: t.space["3"],
      paddingVertical: t.space["2"],
      borderRadius: BUBBLE_RADIUS,
    },
    bubbleMine: {
      backgroundColor: t.colors.accent,
      borderBottomRightRadius: t.radius.xs,
    },
    bubbleTheirs: {
      backgroundColor: t.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.border,
      borderBottomLeftRadius: t.radius.xs,
    },
    bubbleBare: {
      paddingHorizontal: 0,
      paddingVertical: 0,
      borderRadius: t.radius.lg,
    },
    // Row children do not shrink by default (RN and RN-web): without a cap the bubble keeps its text's
    // one-line width and runs past the row instead of wrapping. A cap, not flexShrink: shrinking would
    // trade the bubble's (and a link card's) width for the web hover actions. Text bubbles only: the
    // link-only card has a fixed width.
    bubbleInRow: {
      maxWidth: "100%",
    },
    // The ring takes its width out of the padding, so the text does not move when editing starts.
    bubbleEditing: {
      borderWidth: EDITING_RING,
      borderColor: t.colors.borderStrong,
      paddingHorizontal: t.space["3"] - EDITING_RING,
      paddingVertical: t.space["2"] - EDITING_RING,
    },
    bubbleFailed: {
      backgroundColor: t.colors.dangerInk,
    },
    bubbleBody: {
      fontFamily: t.fontFamily.bodyRegular,
      fontSize: t.fontSize["15"],
      lineHeight: BUBBLE_LINE,
    },
    bubbleBodyMine: {
      color: t.colors.onAccent,
    },
    bubbleBodyTheirs: {
      color: t.colors.text,
    },
    // A link or a resolved @mention is underlined at body weight: in the link colour on their bubble, in
    // the bubble's own ink on mine.
    mentionToken: {
      color: t.colors.accentText,
      textDecorationLine: "underline",
    },
    mentionTokenMine: {
      color: t.colors.onAccent,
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
      backgroundColor: t.colors.scrimModal,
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
      backgroundColor: t.colors.textSubtle,
    },

    bubbleRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      position: "relative",
    },
    // A row's min-content is its widest unbreakable piece (a URL, a one-line reply quote), which would
    // otherwise widen it past the 80% column.
    bubbleRowFit: {
      maxWidth: "100%",
    },
    // A mine column hugs the screen edge: its row packs toward that edge.
    bubbleRowFitMine: {
      maxWidth: "100%",
      justifyContent: "flex-end",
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
    hoverActionBtn: {
      width: 22,
      height: 22,
      borderRadius: t.radius.pill,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 2,
    },
    withAvatar: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: t.space["2"],
      maxWidth: "100%",
    },
    avatarSlot: {
      width: RUN_AVATAR_SIZE,
      flexShrink: 0,
    },
    withAvatarBody: {
      flexShrink: 1,
      minWidth: 0,
      alignItems: "flex-start",
    },

    mutedPill,
    mutedPillText,

    metaLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["1"],
    },
    editedText: metaText,
    timeText: metaText,
    statusLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["1"],
      marginTop: t.space["1"],
      marginHorizontal: t.space["1"],
    },
    failedText: {
      color: t.colors.dangerInk,
    },

    // Day and time breaks are a line of type in the transcript, not a chip.
    sepRow: {
      alignSelf: "center",
      marginTop: t.space["4"],
      marginBottom: t.space["2"],
    },
    sepText: {
      ...captionStrong,
      textAlign: "center",
    },

    forwardPill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: t.space["1"],
      marginLeft: t.space["3"],
      marginBottom: 2,
    },
    forwardPillText: captionStrong,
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
