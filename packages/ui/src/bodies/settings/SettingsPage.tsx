import React from "react"
import { makeThemedStyles } from "../../theme"
import { useScrollHost } from "../../shell/ScrollHost"

/**
 * The grouped ground every settings page scrolls on. The page title is the header's alone: a second title
 * in the body said the same word twice on phones.
 */
export function SettingsPage({ children }: { children: React.ReactNode }) {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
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
    paddingTop: t.space["4"],
    paddingBottom: t.space["10"],
  },
}))
