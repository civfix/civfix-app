import type { ViewStyle } from "react-native"
import { radius } from "@civfix/tokens"

export const QUOTE_ACCENT_LINE: ViewStyle = {
  width: 3,
  alignSelf: "stretch",
  borderRadius: radius.xs,
}

export function excerptOf(text: string): string {
  return text.replace(/\s+/g, " ").trim()
}
