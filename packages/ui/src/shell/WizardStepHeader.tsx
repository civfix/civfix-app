import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"

export interface WizardStepHeaderProps {
  step: number
  total: number
  title: string
  help?: string
}

export function WizardStepHeader({ step, total, title, help }: WizardStepHeaderProps) {
  const styles = useStyles()
  const { t } = useT("common")
  return (
    <View style={styles.stepHead}>
      <View style={styles.progressRail}>
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            style={[styles.progressSeg, index < step ? styles.progressSegOn : null]}
          />
        ))}
      </View>
      <Text variant="captionStrong" style={styles.stepCount}>{t("wizard_step_count", { current: step, total })}</Text>
      <Text variant="title2" style={styles.stepTitle} accessibilityRole="header">
        {title}
      </Text>
      {help ? <Text variant="footnote" style={styles.stepHelp}>{help}</Text> : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  stepHead: {
    gap: t.space["1"],
  },
  progressRail: {
    flexDirection: "row",
    gap: t.space["1"],
    marginBottom: t.space["1"],
  },
  progressSeg: {
    flex: 1,
    height: t.space["1"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.separator,
  },
  progressSegOn: {
    backgroundColor: t.colors.action,
  },
  stepCount: {
    color: t.colors.text3,
  },
  stepTitle: {
    fontFamily: t.fontFamily.bodyBold,
  },
  stepHelp: {
    color: t.colors.text2,
  },
}))
