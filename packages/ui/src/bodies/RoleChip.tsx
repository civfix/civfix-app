import React from "react"
import { View, StyleSheet } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"

export type RoleChipTone = "neutral" | "lead" | "slot"

export interface RoleChipProps {
  label: string
  tone?: RoleChipTone
}

export function RoleChip({ label, tone = "neutral" }: RoleChipProps) {
  const styles = useStyles()
  return (
    <View
      style={[
        styles.chip,
        tone === "lead" ? styles.chipLead : null,
        tone === "slot" ? styles.chipSlot : null,
      ]}
    >
      <Text variant="captionStrong"
        style={[
          styles.label,
          tone === "lead" ? styles.labelLead : null,
          tone === "slot" ? styles.labelSlot : null,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  chip: {
    flexShrink: 0,
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space.hair,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  chipLead: {
    backgroundColor: t.colors.fill,
    borderColor: t.colors.fill,
  },
  chipSlot: {
    flexShrink: 1,
    maxWidth: 120,
    backgroundColor: t.colors.fill,
    borderColor: t.colors.fill,
  },
  label: {
    color: t.colors.text2,
  },
  labelLead: {
    color: t.colors.action,
  },
  labelSlot: {
    color: t.colors.text2,
  },
}))
