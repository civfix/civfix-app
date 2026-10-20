import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../../../theme"
import { Text } from "../../../typography"
import { Button } from "../../../primitives/Button"
import { SectionHeader } from "../../../primitives/SectionHeader"
import { useT } from "../../../i18n"

export interface WaitlistJoinCardProps {
  pending: boolean
  onJoin: () => void
  error?: string | null
}

/** A full ticketed event: what happened, what the waitlist does, and the one action. No tint or hourglass. */
export function WaitlistJoinCard({ pending, onJoin, error }: WaitlistJoinCardProps) {
  const styles = useStyles()
  const { t } = useT("host-ticket")

  return (
    <View>
      <SectionHeader title={t("waitlist.title")} />
      <View style={styles.block}>
      <Text variant="body" style={styles.body}>
        {t("waitlist.body")}
      </Text>
      {error ? (
        <Text variant="footnote" style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label={t("waitlist.join")} onPress={onJoin} loading={pending} />
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  block: {
    gap: t.space["3"],
  },
  body: {
    color: t.colors.text2,
  },
  error: {
    color: t.colors.danger,
  },
}))
