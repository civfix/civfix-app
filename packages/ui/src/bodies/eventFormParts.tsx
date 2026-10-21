import React from "react"
import { View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { SkeletonBlock, SkeletonGroup, SkeletonText } from "../primitives"
import { useScrollHost } from "../shell/ScrollHost"

/** The host form's field height: its date and time rows match the shared TextField box. */
export const FORM_CONTROL_HEIGHT = 48

const SKELETON_FIELDS = [44, 88, 44, 44, 44] as const

export function EventFormSkeleton() {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  const th = useTheme()
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {SKELETON_FIELDS.map((height, index) => (
        <SkeletonGroup key={index} style={styles.skeletonField}>
          <SkeletonText width="34%" height={11} />
          <SkeletonBlock width="100%" height={height} radius={th.radius.lg} />
        </SkeletonGroup>
      ))}
      <SkeletonBlock width="100%" height={44} radius={th.radius.pill} />
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
    gap: t.space["4"],
  },
  skeletonField: { gap: t.space["2"] },
}))
