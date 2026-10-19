import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { BackButton } from "../shell/ScreenHeader"

export interface GroupWizardHeaderProps {
  title: string
  backLabel: string
  onBack: () => void
  trailing?: React.ReactNode
}


export function GroupWizardHeader({ title, backLabel, onBack, trailing }: GroupWizardHeaderProps) {
  const styles = useGroupWizardHeaderStyles()
  return (
    <View style={styles.header}>
      <BackButton onPress={onBack} accessibilityLabel={backLabel} />
      <Text variant="title3" style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {trailing}
    </View>
  )
}

export const useGroupWizardHeaderStyles = makeThemedStyles((t) => ({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["2"],
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: t.radius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -t.space["2"],
  },
  backPressed: {
    opacity: 0.6,
    backgroundColor: t.colors.fill,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
    color: t.colors.text,
  },
}))
