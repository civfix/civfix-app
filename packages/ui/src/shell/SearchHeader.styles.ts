import { StyleSheet } from "react-native"
import { inputFocusedStyle, makeThemedStyles, space } from "../theme"

const DOCK_CONTROL_SIZE = space["10"]

export const useSearchHeaderStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    height: t.space["10"],
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.md,
    backgroundColor: t.chrome.sheet.input,
  },
  focused: inputFocusedStyle(t),
  input: {
    flex: 1,
    ...t.type.body,
    color: t.colors.text,
    padding: 0,
    minWidth: 0,
  },
  signIn: {
    width: t.space["8"],
    height: t.space["8"],
    borderRadius: t.radius.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.chrome.sheet.input,
  },

  dockedRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingVertical: t.space["2"],
  },
  dockedSearch: {
    flex: 1,
    height: DOCK_CONTROL_SIZE,
    borderRadius: DOCK_CONTROL_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.button.border,
    overflow: "hidden",
  },
  dockedSearchContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["4"],
  },
  dockButton: {
    width: DOCK_CONTROL_SIZE,
    height: DOCK_CONTROL_SIZE,
    borderRadius: DOCK_CONTROL_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.button.border,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  dockIcon: {
    zIndex: 1,
    pointerEvents: "none",
  },
  buttonHovered: {
    opacity: 0.85,
  },
  buttonPressed: {
    opacity: 0.6,
  },
}))
