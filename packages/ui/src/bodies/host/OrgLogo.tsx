import React from "react"
import { Image, StyleSheet, View } from "react-native"
import { makeThemedStyles, useTheme } from "../../theme"
import { Text } from "../../typography"

/**
 * An organization's logo: a rounded square at every size (a person is a circle), the first letter of the
 * name on the quiet fill when there is no logo.
 */
export function OrgLogo({ name, logoUrl, size }: { name: string; logoUrl: string | null | undefined; size: number }) {
  const styles = useStyles()
  const th = useTheme()
  // A rounded square at every size: the corner scales down with small marks, or a 20pt logo reads as a circle.
  const frame = { width: size, height: size, borderRadius: Math.min(th.radius.md, Math.round(size * 0.22)) }
  if (logoUrl) {
    return <Image source={{ uri: logoUrl }} style={[styles.logo, frame]} resizeMode="cover" accessibilityIgnoresInvertColors />
  }
  return (
    <View style={[styles.logo, frame]} aria-hidden importantForAccessibility="no">
      <Text variant="title2" color={th.colors.text2}>
        {name.trim().charAt(0).toUpperCase()}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  logo: {
    borderRadius: t.radius.md,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
}))
