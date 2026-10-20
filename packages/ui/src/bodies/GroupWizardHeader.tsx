import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { ScreenHeader } from "../shell/ScreenHeader"

export interface GroupWizardHeaderProps {
  title: string
  backLabel: string
  onBack: () => void
  trailing?: React.ReactNode
}

/** The create pages own their header (they are full-screen), drawn with the shared detail toolbar. */
export function GroupWizardHeader({ title, backLabel, onBack, trailing }: GroupWizardHeaderProps) {
  const styles = useStyles()
  return (
    <View style={styles.header}>
      <ScreenHeader title={title} onBack={onBack} backLabel={backLabel} trailing={trailing} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  header: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["1"],
    paddingBottom: t.space["1"],
  },
}))
