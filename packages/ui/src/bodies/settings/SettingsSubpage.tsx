import React from "react"
import type { StyleProp, TextStyle } from "react-native"
import { makeThemedStyles, useLayoutMode } from "../../theme"
import { Text } from "../../typography"
import { useScrollHost } from "../../shell/ScrollHost"

export function SettingsSubpage({
  title,
  subtitle,
  subtitleStyle,
  children,
}: {
  title: string
  subtitle: string
  subtitleStyle?: StyleProp<TextStyle>
  children: React.ReactNode
}) {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  // In expanded layout the panel header already shows the title.
  const headerTitlesPanel = useLayoutMode() === "expanded"

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {headerTitlesPanel ? null : <Text variant="title2" style={styles.title}>{title}</Text>}
      <Text variant="footnote" style={[styles.subtitle, subtitleStyle, headerTitlesPanel ? styles.subtitleAlone : null]}>
        {subtitle}
      </Text>
      {children}
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
    backgroundColor: t.colors.bgGrouped,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
  },
  title: {
    color: t.colors.text,
  },
  subtitle: {
    color: t.colors.text3,
    marginTop: t.space["1"],
    marginBottom: t.space["4"],
  },
  subtitleAlone: {
    marginTop: 0,
  },
}))
