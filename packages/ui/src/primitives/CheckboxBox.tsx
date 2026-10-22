import React from "react"
import { View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Icon, iconMap } from "../typography"

export type SelectionTone = "action" | "messaging"

/** `messaging` when the box picks the people of a chat, which wears messaging's green; elsewhere the coral. */
export function CheckboxBox({ checked, tone = "action" }: { checked: boolean; tone?: SelectionTone }) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <View style={[styles.box, checked ? (tone === "messaging" ? styles.boxCheckedMessaging : styles.boxChecked) : null]}>
      {checked ? <Icon icon={iconMap.Check} size="sm" color={th.colors.onAction} /> : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  box: {
    width: 22,
    height: 22,
    borderRadius: t.radius.xs,
    borderWidth: 1.5,
    borderColor: t.colors.outline,
    backgroundColor: t.colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    backgroundColor: t.colors.action,
    borderColor: t.colors.action,
  },
  boxCheckedMessaging: {
    backgroundColor: t.colors.messaging,
    borderColor: t.colors.messaging,
  },
}))
