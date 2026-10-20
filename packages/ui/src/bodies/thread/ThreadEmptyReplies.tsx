import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../../theme"
import { Text } from "../../typography"
import { useT } from "../../i18n"

export function ThreadEmptyReplies() {
  const styles = useStyles()
  const { t } = useT("home-feed")
  return (
    <View style={styles.root}>
      <Text variant="footnote">{t("thread.no_replies")}</Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["1"],
    paddingBottom: t.space["8"],
  },
}))
