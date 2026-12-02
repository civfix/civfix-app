import type { ReportStatus } from "@civfix/contract"
import type { ThemeColors } from "../theme"

/**
 * A status said as a word straight on the page (a header subtitle), not inside its pill: the pill inks are
 * matched to their washes and fall under 4.5:1 on the bare grounds, so these are the AA text inks.
 */
export function reportStatusWordInk(status: ReportStatus, colors: ThemeColors): string {
  switch (status) {
    case "resolved":
      return colors.successText
    case "in_progress":
    case "acknowledged":
      return colors.chipInk.sun
    case "rejected":
      return colors.dangerInk
    case "submitted":
    case "published":
    case "held":
    default:
      return colors.textMuted
  }
}
