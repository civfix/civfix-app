import React, { useCallback, useMemo } from "react"
import { StyleSheet, View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { ChromeSurface } from "../surface"
import { IconButton } from "../primitives"
import { useNavStore, type DetailEntry, type View as NavView } from "../nav"
import { useT } from "../i18n"
import type { AppShellProps } from "./types"

type RenderBody = NonNullable<AppShellProps["renderBody"]>

const POPOVER_W = 320
/** The drop pin stands this tall above its tip; the card clears it by one small gap. */
export const DROP_PIN_CLEARANCE = 56

/**
 * The dropped pin's menu on wide screens: a small card standing on the pin, with one close control. The
 * camera has already centred the pin in the visible map (`dropPinCameraTarget`), so the card is placed from
 * the same centre rather than measured from the marker.
 */
export function DropPinPopover({
  entry,
  renderBody,
  view,
  centerX,
  bottom,
}: {
  entry: DetailEntry
  renderBody: RenderBody
  view: NavView
  centerX: number
  /** Distance from the window's bottom edge to the card's bottom: just above the pin's head. */
  bottom: number
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("nav")
  const body = useMemo(() => renderBody(entry, view), [renderBody, entry, view])
  const close = useCallback(() => useNavStore.getState().back(), [])
  return (
    <View
      style={[styles.anchor, { left: centerX - POPOVER_W / 2, bottom }]}
      pointerEvents="box-none"
    >
      <ChromeSurface kind="popover" style={[styles.card, th.shadows.overlay]}>
        <View style={styles.head}>
          <Text variant="title3" accessibilityRole="header" style={styles.title}>
            {t("title.drop_pin")}
          </Text>
          <IconButton icon={iconMap.Close} accessibilityLabel={t("a11y.close")} onPress={close} />
        </View>
        {body}
      </ChromeSurface>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  anchor: {
    position: "absolute",
    width: POPOVER_W,
    zIndex: 62,
  },
  card: {
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.popover.border,
    overflow: "hidden",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: t.space["4"],
    paddingRight: t.space["1"],
    paddingTop: t.space["1"],
  },
  title: {
    flex: 1,
  },
}))
