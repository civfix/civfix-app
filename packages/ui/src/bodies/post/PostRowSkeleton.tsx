import React from "react"
import { Platform, StyleSheet, View } from "react-native"
import { MIN_TOUCH_TARGET, makeThemedStyles } from "../../theme"
import { POST_AVATAR } from "./postLayout"

const MEDIA_ASPECT = 16 / 9

/**
 * A loading post row drawn in the row's own geometry (byline, two lines of words, an attachment block on
 * alternate rows, the action row, the rule), so the first page lands without a jump.
 */
export function PostRowSkeleton({ withMedia = false }: { withMedia?: boolean }) {
  const styles = useStyles()
  return (
    <View>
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
        {withMedia ? <View style={styles.media} /> : null}
        <View style={styles.actions}>
          <View style={styles.action} />
          <View style={styles.action} />
          <View style={styles.action} />
        </View>
      </View>
      <View style={styles.rule} />
    </View>
  )
}

/** The feed's first-page placeholder: three rows, the middle one with an attachment, as real pages run. */
export function PostListSkeleton() {
  return (
    <>
      <PostRowSkeleton />
      <PostRowSkeleton withMedia />
      <PostRowSkeleton />
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: { gap: t.space["2"], paddingHorizontal: t.space["4"], paddingTop: t.space["4"] },
  byline: { flexDirection: "row", alignItems: "center", gap: t.space["3"] },
  bylineCopy: { flex: 1, gap: t.space["2"] },
  avatar: { width: POST_AVATAR, height: POST_AVATAR, borderRadius: t.radius.pill, backgroundColor: t.colors.fill },
  line: { height: t.space["3"], borderRadius: t.radius.xs, backgroundColor: t.colors.fill },
  name: { width: "36%" },
  age: { width: "16%" },
  wide: { width: "92%" },
  short: { width: "64%" },
  media: { width: "100%", aspectRatio: MEDIA_ASPECT, borderRadius: t.radius.md, backgroundColor: t.colors.fill },
  actions: { flexDirection: "row", alignItems: "center", gap: t.space["8"], minHeight: MIN_TOUCH_TARGET },
  action: { width: t.space["6"], height: t.space["3"], borderRadius: t.radius.xs, backgroundColor: t.colors.fill },
  rule: Platform.OS === "web"
    ? { height: 1, backgroundColor: t.colors.separator }
    : { height: StyleSheet.hairlineWidth, backgroundColor: t.colors.separator },
}))
