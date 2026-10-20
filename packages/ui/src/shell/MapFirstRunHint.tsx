import React from "react"
import { View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { IconButton } from "../primitives/IconButton"
import { useT } from "../i18n"
import { useFirstRunStore } from "./firstRunStore"

export interface MapFirstRunHintProps {
  bottom: number
  left: number
  right: number
  /** A pointer map drops a pin with a right-click; a touch map with press and hold. */
  pointer?: boolean
}

/**
 * The whole first-run lesson, shown once on the map instead of a tour before it: what a pin is, the one
 * gesture nobody would guess (press and hold to report a spot), and that civfix is not an emergency line.
 * The map stays usable underneath, and closing it is the only thing it asks for.
 */
export function MapFirstRunHint({ bottom, left, right, pointer = false }: MapFirstRunHintProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const seen = useFirstRunStore((s) => s.mapHintSeen)
  const dismiss = useFirstRunStore((s) => s.dismissMapHint)
  if (seen) return null
  return (
    <View style={[styles.anchor, { bottom, left, right }]} pointerEvents="box-none">
      <View style={[styles.card, th.shadows.raised]} accessibilityRole="summary">
        <View style={styles.copy}>
          <Text variant="headline">{t("first_run_hint.title")}</Text>
          <Text variant="footnote" color={th.colors.text2}>
            {t(pointer ? "first_run_hint.body_pointer" : "first_run_hint.body")}
          </Text>
          <Text variant="footnoteStrong">{t("first_run_hint.emergency")}</Text>
        </View>
        <View style={styles.close}>
          <IconButton icon={iconMap.Close} glyph="md" accessibilityLabel={t("first_run_hint.dismiss")} onPress={dismiss} />
        </View>
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  anchor: {
    position: "absolute",
    alignItems: "stretch",
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    maxWidth: 480,
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    paddingVertical: t.space["3"],
    paddingLeft: t.space["4"],
    paddingRight: t.space["1"],
  },
  copy: {
    flex: 1,
    gap: t.space["1"],
    paddingTop: t.space["1"],
  },
  close: {
    marginTop: -t.space["1"],
  },
}))
