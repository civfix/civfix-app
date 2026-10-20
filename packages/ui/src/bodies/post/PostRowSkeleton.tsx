import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../../theme"
import { POST_AVATAR } from "./postLayout"

/** A loading post row drawn in the stacked row's own geometry, so the first page lands without a jump. */
export function PostRowSkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.row}>
      <View style={styles.byline}>
        <View style={styles.avatar} />
        <View style={styles.bylineCopy}>
          <View style={[styles.line, styles.name]} />
          <View style={[styles.line, styles.age]} />
        </View>
      </View>
      <View style={[styles.line, styles.wide]} />
      <View style={[styles.line, styles.short]} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: { gap: t.space["2"], paddingHorizontal: t.space["4"], paddingVertical: t.space["4"] },
  byline: { flexDirection: "row", alignItems: "center", gap: t.space["3"] },
  bylineCopy: { flex: 1, gap: t.space["2"] },
  avatar: { width: POST_AVATAR, height: POST_AVATAR, borderRadius: t.radius.pill, backgroundColor: t.colors.fill },
  line: { height: t.space["3"], borderRadius: t.radius.xs, backgroundColor: t.colors.fill },
  name: { width: "36%" },
  age: { width: "16%" },
  wide: { width: "92%" },
  short: { width: "64%" },
}))
