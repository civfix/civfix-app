import React from "react"
import { View, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme } from "../../../theme"
import { Text, Icon, iconMap } from "../../../typography"
import { Button } from "../../../primitives/Button"
import { useT } from "../../../i18n"

export interface WaitlistJoinCardProps {
  pending: boolean
  onJoin: () => void
  error?: string | null
}

export function WaitlistJoinCard({ pending, onJoin, error }: WaitlistJoinCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-ticket")

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Icon icon={iconMap.Hourglass} size="sm" color={th.colors.warning} />
        <Text variant="headline" style={styles.title}>{t("waitlist.title")}</Text>
      </View>
      <Text variant="footnote" style={styles.body}>{t("waitlist.body")}</Text>
      {error ? (
        <Text variant="captionStrong" style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label={t("waitlist.join")} onPress={onJoin} loading={pending} />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    gap: t.space["2"],
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.fill,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  title: {
    color: t.colors.text,
  },
  body: {
    color: t.colors.text2,
  },
  error: {
    color: t.colors.danger,
  },
}))
