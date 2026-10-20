import { StyleSheet } from "react-native"
import { makeThemedStyles } from "../../theme"

export const useTranscriptStyles = makeThemedStyles((t) => {
  const statusRow = {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["1"],
  } as const
  return {
    root: { flex: 1, backgroundColor: t.colors.bg },
    flex: { flex: 1 },
    center: {
      flexGrow: 1,
      justifyContent: "center",
    },

    headerHost: {
      backgroundColor: t.colors.bg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: t.colors.separator,
      paddingHorizontal: t.space["4"],
    },
    headerHostCompact: {
      paddingTop: t.space["1"],
      paddingBottom: t.space["1"],
    },
    headerHostExpanded: {
      paddingTop: t.space["3"],
      paddingBottom: t.space["2"],
    },

    listHost: {
      flex: 1,
      position: "relative",
    },
    list: {
      flex: 1,
    },
    listContent: {
      paddingHorizontal: t.space["4"],
      paddingTop: t.space["3"],
      paddingBottom: t.space["3"],
      flexGrow: 1,
    },

    newPill: {
      position: "absolute",
      bottom: t.space["3"],
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["1"],
      paddingHorizontal: t.space["3"],
      paddingVertical: t.space["2"],
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.action,
      ...t.shadows.pin,
    },
    newPillText: {
      ...t.type.captionStrong,
      color: t.colors.onAction,
    },

    offlineRow: statusRow,
    offlineText: {
      flex: 1,
      minWidth: 0,
    },
    errorRow: statusRow,
    errorText: {
      flex: 1,
    },

    // Takes the composer's place, on the composer's ground, until the viewer joins.
    joinBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["3"],
      paddingHorizontal: t.space["4"],
      paddingVertical: t.space["3"],
      backgroundColor: t.colors.bg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: t.colors.separator,
    },
    joinBannerLabel: { flex: 1, minWidth: 0 },
    pressed: {
      opacity: 0.85,
    },
  }
})
