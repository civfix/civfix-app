import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { ToggleRowContent } from "./ToggleRowContent"

export interface ToggleProps {
  label: string
  value: boolean
  onValueChange: (next: boolean) => void
  helper?: string
}

export function Toggle({ label, value, onValueChange, helper }: ToggleProps) {
  const styles = useStyles()
  return (
    <View style={styles.row}>
      <ToggleRowContent
        label={label}
        hint={helper}
        value={value}
        onValueChange={onValueChange}
        columnStyle={styles.textCol}
      >
        <Text variant="body">{label}</Text>
        {helper ? (
          <Text variant="footnote" style={styles.helper}>
            {helper}
          </Text>
        ) : null}
      </ToggleRowContent>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  // A switch is a row in its list, like a settings row: no card around one control.
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: t.space["2"],
    minHeight: 52,
  },
  textCol: {
    flex: 1,
    marginRight: t.space["3"],
  },
  helper: {
    marginTop: t.space.hair,
    color: t.colors.text2,
  },
}))
