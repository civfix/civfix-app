import React, { useCallback } from "react"
import { View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { iconMap } from "../typography"
import { Button } from "../primitives/Button"
import { openReportFlow } from "../bodies/composerCreateFlow"
import { useHaptics } from "../capabilities"
import { useT } from "../i18n"

export interface MapReportButtonProps {
  /** Distance from the bottom edge: the measured dock footprint, so the button sits on the dock, not under it. */
  bottom: number
  right: number
}

/**
 * The map's one primary action, anchored above the dock in the thumb zone. It replaces the Report tab: the
 * flow starts from the camera, so the button carries the camera glyph and the same verb the flow uses.
 */
export function MapReportButton({ bottom, right }: MapReportButtonProps) {
  const styles = useStyles()
  const th = useTheme()
  const haptics = useHaptics()
  const { t } = useT("nav")
  const onPress = useCallback(() => {
    haptics.impactLight()
    openReportFlow()
  }, [haptics])
  return (
    <View style={[styles.anchor, { bottom, right }]} pointerEvents="box-none">
      <Button
        label={t("tab.report")}
        icon={iconMap.Camera}
        onPress={onPress}
        style={[styles.button, th.shadows.raised]}
      />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  anchor: {
    position: "absolute",
    alignItems: "flex-end",
  },
  button: {
    paddingHorizontal: t.space["5"],
  },
}))
