import React from "react"
import { View, type StyleProp, type ViewStyle } from "react-native"
import { headingLevel, makeThemedStyles } from "../theme"
import { Text } from "../typography"

export interface SectionHeaderProps {
  /** Sentence case, names the content below. A count belongs in the name ("12 going"), not in a badge. */
  title: string
  trailing?: React.ReactNode
  /** 3 for a group nested inside another section, so screen readers keep the outline. */
  level?: 2 | 3
  style?: StyleProp<ViewStyle>
}

/**
 * Names a group when a screen has two or more. It replaces the tracked uppercase eyebrow: platform
 * grouped-list style, quiet, gutter-aligned. The stack that holds the sections owns the 24pt above it, so
 * the header only keeps the 8pt below that binds it to its own content.
 */
export function SectionHeader({ title, trailing, level = 2, style }: SectionHeaderProps) {
  const styles = useStyles()
  return (
    <View style={[styles.row, style]}>
      <Text variant="footnoteStrong" style={styles.title} accessibilityRole="header" {...headingLevel(level)}>
        {title}
      </Text>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: t.space["2"],
    minHeight: 18,
    marginBottom: t.space["2"],
  },
  title: {
    flexShrink: 1,
  },
  trailing: {
    flexShrink: 0,
  },
}))
