import { StyleSheet } from "react-native"
import { makeThemedStyles } from "../../../theme"

export const useCertificateCardStyles = makeThemedStyles((t) => ({
  summary: {
    marginTop: t.space["1"],
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: t.space["2"],
    marginTop: t.space["3"],
  },
  readyPanel: {
    marginTop: t.space["3"],
    padding: t.space["3"],
    borderRadius: t.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.bg,
  },
  readyHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  fullAction: {
    marginTop: t.space["3"],
  },
  hint: {
    marginTop: t.space["2"],
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginTop: t.space["3"],
  },
  codeCopy: {
    flex: 1,
    minWidth: 0,
  },
  fallbackUrl: {
    flex: 1,
    minWidth: 0,
  },
  revoke: {
    alignItems: "flex-start",
    marginTop: t.space["2"],
  },
}))
