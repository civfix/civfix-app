import React from "react"
import { ActivityIndicator, StyleSheet, View } from "react-native"
import { Text, iconMap } from "../typography"
import { makeThemedStyles, useTheme } from "../theme"
import { Button } from "../primitives/Button"
import { useT } from "../i18n"

export interface MapPendingProps {
  /**
   * Every automatic source has answered and none placed the map (no precise fix, no approximate area,
   * nothing remembered). The spinner would then turn forever, so the state says so and offers the one
   * thing that can still start the map.
   */
  stalled?: boolean
  onUseLocation?: () => void
}

export function MapPending({ stalled = false, onUseLocation }: MapPendingProps) {
  const { t } = useT("map-ui")
  const th = useTheme()
  const styles = useStyles()

  if (stalled) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.wrap]}>
        <View style={styles.stalled}>
          <Text variant="title3" style={styles.center}>
            {t("pending.stalled_title")}
          </Text>
          <Text variant="footnote" color={th.colors.text2} style={styles.center}>
            {t("pending.stalled_body")}
          </Text>
          {onUseLocation ? (
            <Button
              variant="secondary"
              icon={iconMap.Navigation}
              label={t("pending.use_location")}
              onPress={onUseLocation}
              style={styles.action}
            />
          ) : null}
        </View>
      </View>
    )
  }

  return (
    <View style={[StyleSheet.absoluteFill, styles.wrap]} accessibilityRole="progressbar">
      <ActivityIndicator color={th.colors.text3} />
      <Text variant="footnoteStrong" color={th.colors.text2}>
        {t("finding_area")}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["3"],
    paddingHorizontal: t.space["8"],
    backgroundColor: t.colors.fill,
  },
  stalled: {
    alignItems: "center",
    gap: t.space["2"],
    maxWidth: 320,
  },
  center: {
    textAlign: "center",
  },
  action: {
    marginTop: t.space["3"],
  },
}))
