import { Platform, StyleSheet } from "react-native"
import { makeThemedStyles } from "../../theme"
import { pillButton } from "./styleParts"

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
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: t.space["8"],
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.fill,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: t.space["4"],
    },
    emptyIconMoss: {
      backgroundColor: t.colors.fill,
    },
    emptyTitle: { textAlign: "center", marginBottom: t.space["2"] },
    emptyBody: { textAlign: "center", maxWidth: 300 },

    headerHost: {
      backgroundColor: t.colors.bg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: t.colors.separator,
    },
    headerHostCompact: {
      paddingHorizontal: t.space["4"],
      paddingTop: t.space["2"],
      paddingBottom: t.space["3"],
    },
    headerHostExpanded: {
      paddingHorizontal: t.space["4"],
      paddingTop: t.space["4"],
      paddingBottom: t.space["3"],
      ...(Platform.OS === "web"
        ? { borderBottomWidth: 1, borderBottomColor: t.colors.separator }
        : { borderBottomColor: t.colors.outline }),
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

    joinBanner: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: t.space["3"],
      paddingHorizontal: t.space["4"],
      paddingVertical: t.space["3"],
      backgroundColor: t.colors.fill,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: t.colors.separator,
    },
    joinBannerText: { flexDirection: "row", alignItems: "center", gap: t.space["2"], flex: 1, minWidth: 0 },
    joinBannerLabel: { flex: 1 },
    joinBannerBtn: {
      ...pillButton(t),
      backgroundColor: t.colors.action,
    },
    joinBannerBtnText: {
      ...t.type.footnoteStrong,
      color: t.colors.onAction,
    },
    pressed: {
      opacity: 0.85,
    },
  }
})
