import React from "react"
import { StyleSheet, View } from "react-native"
import { makeThemedStyles } from "../theme"
import { ScreenHeader } from "../shell/ScreenHeader"

/**
 * How the title is announced. `heading`: the level-1 page heading. `label`: a plain label, for a body
 * whose content carries its own heading.
 */
export type DetailBodyCompactTitle = "heading" | "label"

export interface DetailBodyHeaderProps {
  title: string
  backLabel: string
  onBack: () => void
  compactTitle: DetailBodyCompactTitle
}

/** A body that owns its header (thread, person) renders the shared detail toolbar, in every layout. */
export function DetailBodyHeader({ title, backLabel, onBack, compactTitle }: DetailBodyHeaderProps) {
  const styles = useStyles()
  return (
    <View style={styles.header}>
      <ScreenHeader title={title} onBack={onBack} backLabel={backLabel} titleRole={compactTitle} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  header: {
    flexShrink: 0,
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["1"],
    backgroundColor: t.colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
}))
