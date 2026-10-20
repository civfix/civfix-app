import React from "react"
import { View } from "react-native"
import { makeThemedStyles, radius, MIN_TOUCH_TARGET } from "../../theme"
import { BUTTON_HEIGHT, SkeletonBlock, SkeletonGroup, SkeletonList } from "../../primitives"
import { ProfileHeaderSkeleton } from "../profile/ProfileHeader"

/** Mirrors the loaded page: the shared header, the two action buttons, the tab row, then rows. */
export function PersonDetailSkeleton() {
  const styles = useStyles()
  return (
    <SkeletonGroup>
      <ProfileHeaderSkeleton />
      <View style={styles.actions}>
        <SkeletonBlock width="42%" height={BUTTON_HEIGHT.regular} radius={radius.pill} />
        <SkeletonBlock width="42%" height={BUTTON_HEIGHT.regular} radius={radius.pill} />
      </View>
      <View style={styles.tabs}>
        <SkeletonBlock width={72} height={MIN_TOUCH_TARGET} radius={radius.pill} />
        <SkeletonBlock width={72} height={MIN_TOUCH_TARGET} radius={radius.pill} />
        <SkeletonBlock width={72} height={MIN_TOUCH_TARGET} radius={radius.pill} />
      </View>
      <SkeletonList rows={3} kind="text" />
    </SkeletonGroup>
  )
}

const useStyles = makeThemedStyles((t) => ({
  actions: {
    flexDirection: "row",
    gap: t.space["2"],
    marginTop: t.space["4"],
  },
  tabs: {
    flexDirection: "row",
    gap: t.space["2"],
    marginTop: t.space["5"],
    marginBottom: t.space["3"],
  },
}))
