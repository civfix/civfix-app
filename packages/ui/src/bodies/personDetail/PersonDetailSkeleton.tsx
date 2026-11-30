import React from "react"
import { View } from "react-native"
import { radius } from "../../theme"
import { BUTTON_HEIGHT, SkeletonBlock, SkeletonGroup, SkeletonList, SkeletonText } from "../../primitives"
import { PERSON_HERO_AVATAR, usePersonDetailStyles } from "./personDetailStyles"

/** Mirrors the loaded page: the centred hero, the numbers, the two action pills, the tab track, then rows. */
export function PersonDetailSkeleton() {
  const styles = usePersonDetailStyles()
  return (
    <SkeletonGroup>
      <View style={styles.hero}>
        <SkeletonBlock width={PERSON_HERO_AVATAR} height={PERSON_HERO_AVATAR} radius={PERSON_HERO_AVATAR / 2} />
        <SkeletonText width={168} height={18} style={styles.skeletonName} />
        <SkeletonText width={104} height={12} style={styles.skeletonHandle} />
        <SkeletonText width={248} height={12} style={styles.skeletonBio} />
      </View>
      <View style={styles.skeletonStats}>
        <SkeletonBlock width="30%" height={44} radius={radius.md} />
        <SkeletonBlock width="30%" height={44} radius={radius.md} />
        <SkeletonBlock width="30%" height={44} radius={radius.md} />
      </View>
      <View style={styles.actions}>
        <SkeletonBlock width="42%" height={BUTTON_HEIGHT.regular} radius={radius.pill} style={styles.action} />
        <SkeletonBlock width="42%" height={BUTTON_HEIGHT.regular} radius={radius.pill} style={styles.action} />
      </View>
      <SkeletonBlock width="100%" height={42} radius={radius.pill} style={styles.skeletonTabs} />
      <SkeletonList rows={3} kind="text" />
    </SkeletonGroup>
  )
}
