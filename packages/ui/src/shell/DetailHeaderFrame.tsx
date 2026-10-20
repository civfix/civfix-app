import React from "react"
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"
import { makeThemedStyles, useLayoutMode } from "../theme"
import { PAGE_HEADER_STYLE } from "./pageStackMotion"

/**
 * The frame every detail toolbar sits in, whoever draws it: the page stack's `DetailHeader`, the expanded
 * panel's header, and a body that owns its header (thread, person, report flow, new group, a chat). One
 * frame per layout so the back chevron and the title land on the same x and y on every pushed screen.
 */
export function useDetailHeaderFrameStyle(): StyleProp<ViewStyle> {
  const styles = useStyles()
  return useLayoutMode() === "expanded" ? styles.expanded : styles.compact
}

export function DetailHeaderFrame({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const frame = useDetailHeaderFrameStyle()
  return <View style={[frame, style]}>{children}</View>
}

const useStyles = makeThemedStyles((t) => ({
  compact: {
    ...PAGE_HEADER_STYLE,
    backgroundColor: t.colors.bg,
  },
  expanded: {
    flexShrink: 0,
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["2"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
    backgroundColor: t.colors.bg,
  },
}))
