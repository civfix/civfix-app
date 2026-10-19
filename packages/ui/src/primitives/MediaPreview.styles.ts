import { StyleSheet } from "react-native"
import { makeThemedStyles } from "../theme"

export const useMediaPreviewStyles = makeThemedStyles((t) => ({
  frame: {
    width: "100%",
    borderRadius: t.radius.lg,
    overflow: "hidden",
    backgroundColor: t.colors.fill,
  },
  framed: t.imageFrame,
  fallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
  },
  fallbackText: {
    fontFamily: t.fontFamily.bodySemiBold,
  },
  videoTag: {
    position: "absolute",
    top: t.space["2"],
    left: t.space["2"],
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space["1"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.scrim,
    pointerEvents: "none",
  },
  videoTagText: {
    fontFamily: t.fontFamily.bodySemiBold,
  },
}))
