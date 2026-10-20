import React from "react"
import { StyleSheet, View } from "react-native"
import { makeThemedStyles } from "../../theme"

/** One row of an attach picker (events, reports): flat, with a rule under it, like every other list. */
export function PickerRow({ children }: { children: React.ReactNode }) {
  const styles = useStyles()
  return <View style={styles.row}>{children}</View>
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
}))
