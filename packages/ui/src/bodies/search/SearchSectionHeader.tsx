import React from "react"
import { View, type StyleProp, type ViewStyle } from "react-native"
import { headingLevel } from "../../theme"
import { Text } from "../../typography"
import { Button } from "../../primitives"
import { useSearchStyles } from "./searchStyles"

export interface SearchSectionLink {
  label: string
  a11y: string
  onPress: () => void
}

/**
 * Main's search section heading ("Suggested people", "Events in your area"): one bold heading style for the
 * resting page, the recents and the result groups, with at most one text action at its end.
 */
export function SearchSectionHeader({
  title,
  link,
  style,
}: {
  title: string
  link?: SearchSectionLink | null
  style?: StyleProp<ViewStyle>
}) {
  const styles = useSearchStyles()
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text variant="title2" accessibilityRole="header" {...headingLevel(2)} style={styles.sectionTitle}>
        {title}
      </Text>
      {link ? (
        <Button
          label={link.label}
          accessibilityLabel={link.a11y}
          variant="tertiary"
          edge="end"
          size="compact"
          onPress={link.onPress}
        />
      ) : null}
    </View>
  )
}
