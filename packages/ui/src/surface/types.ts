import type React from "react"
import type { StyleProp, ViewStyle } from "react-native"

export type ChromeKind = "button" | "sheet" | "popover" | "dock"

export interface ChromeSurfaceProps {
  kind: ChromeKind
  children?: React.ReactNode
  style?: StyleProp<ViewStyle>
  pointerEvents?: ViewStyle["pointerEvents"]
}
