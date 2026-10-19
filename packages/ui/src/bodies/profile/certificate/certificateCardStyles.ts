import { StyleSheet } from "react-native"
import { makeThemedStyles, hitSlopToTarget, MIN_TOUCH_TARGET } from "../../../theme"

const CONFIRM_BTN_HEIGHT = 34
export const CONFIRM_BTN_HIT_SLOP = {
  top: hitSlopToTarget(CONFIRM_BTN_HEIGHT),
  bottom: hitSlopToTarget(CONFIRM_BTN_HEIGHT),
}
// The link renders about 25pt tall (12.5px label, 4px padding); 10pt of slop each way reaches 44.
export const REVOKE_LINK_HIT_SLOP = { top: 10, bottom: 10, left: 8, right: 8 }

export const useCertificateCardStyles = makeThemedStyles((t) => ({
  wrap: {
    marginTop: t.space["4"],
    gap: t.space["2"],
  },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  blurb: {
    ...t.type.caption,
    color: t.colors.text3,
  },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
    height: MIN_TOUCH_TARGET,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.surface,
    borderWidth: 1.5,
    borderColor: t.colors.outline,
  },
  pillDisabled: {
    opacity: 0.5,
  },
  pillText: {
    ...t.type.headline,
    color: t.colors.text,
  },
  pressedDim: {
    opacity: 0.85,
  },

  hint: {
    ...t.type.caption,
    color: t.colors.text3,
  },
  errorLine: {
    ...t.type.captionStrong,
    color: t.colors.danger,
  },

  issued: {
    padding: t.space["3"],
    gap: t.space["2"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
    borderWidth: 1.5,
    borderColor: t.colors.fill,
  },
  issuedHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  issuedTitle: {
    ...t.type.footnoteStrong,
    color: t.colors.success,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  code: {
    flex: 1,
    minWidth: 0,
    ...t.type.mono,
    color: t.colors.text2,
  },
  copyBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.surface,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  summaryDot: {
    marginHorizontal: t.space["1"],
  },
  summaryText: {
    ...t.type.caption,
    color: t.colors.text3,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  openBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    height: 36,
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.surface,
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    height: 36,
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.pill,
    backgroundColor: "transparent",
  },
  openText: {
    ...t.type.footnoteStrong,
    color: t.colors.action,
  },
  fallbackBlock: {
    gap: t.space["1"],
  },
  fallbackLabel: {
    ...t.type.captionStrong,
    color: t.colors.text2,
  },
  fallbackUrl: {
    flex: 1,
    minWidth: 0,
    ...t.type.mono,
    color: t.colors.text3,
  },
  expiry: {
    ...t.type.caption,
    color: t.colors.text3,
  },
  expiryCountdown: {
    ...t.type.captionStrong,
    color: t.colors.text3,
  },
  expirySoon: {
    color: t.colors.action,
  },
  verifyAt: {
    ...t.type.caption,
    color: t.colors.text3,
  },

  revokeLink: {
    alignSelf: "flex-start",
    paddingVertical: t.space["1"],
  },
  revokeLinkText: {
    ...t.type.captionStrong,
    color: t.colors.text3,
  },
  confirm: {
    gap: t.space["2"],
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  confirmBody: {
    ...t.type.caption,
    color: t.colors.text2,
  },
  confirmActions: {
    flexDirection: "row",
    gap: t.space["2"],
  },
  confirmKeep: {
    height: CONFIRM_BTN_HEIGHT,
    paddingHorizontal: t.space["4"],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  confirmKeepText: {
    ...t.type.footnoteStrong,
    color: t.colors.text,
  },
  confirmRevoke: {
    height: CONFIRM_BTN_HEIGHT,
    paddingHorizontal: t.space["4"],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
    borderWidth: 1.5,
    borderColor: t.colors.fill,
  },
  confirmRevokeText: {
    ...t.type.footnoteStrong,
    color: t.colors.text,
  },
}))
