import React from "react"
import { StyleSheet, View } from "react-native"
import { ScreenHeader } from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { makeThemedStyles } from "@/theme"

export interface RouteHeaderProps {
  title: string
  onBack: () => void
}

/** A native route's header is the shared detail toolbar, so app-only routes match the shell's pages. */
export function RouteHeader({ title, onBack }: RouteHeaderProps) {
  const styles = useStyles()
  const { t } = useT("nav")
  return (
    <View style={styles.header}>
      <ScreenHeader title={title} onBack={onBack} backLabel={t("a11y.back")} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  header: {
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["1"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
}))
