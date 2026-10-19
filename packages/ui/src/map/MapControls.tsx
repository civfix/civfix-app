import React from "react"
import { View, Pressable, StyleSheet } from "react-native"
import {
  space,
  useLayoutMode,
  focusRingProps,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webTransition,
  HOVERED_OPACITY,
} from "../theme"
import { Brand, GlassButton, openBrandAbout } from "../primitives"
import { Icon, iconMap } from "../typography"
import { ChromeSurface } from "../surface"
import { LayersPopover, useLayersPopoverPresence } from "./LayersPopover"
import { MapHeaderActions } from "./MapHeaderActions"
import { MapThemeToggle } from "./MapThemeToggle"
import { useReportFilterStore } from "./filterStore"
import { useT } from "../i18n"
import { HEADER_GLYPH_SIZE } from "../primitives/headerControls"
import { MAP_ACTION_GAP, MAP_ACTIONS_RIGHT, NAV_FOOTPRINT } from "../shell/expandedFramePlan"
import { GLASS_CONTROL_SIZE } from "./mapControlMetrics"

export interface MapControlsProps {
  topInset?: number
  unreadCount?: number
  onLocate: () => void
}

export function MapControls({ topInset = 0, onLocate }: MapControlsProps) {
  const styles = useStyles()
  const th = useTheme()
  const top = topInset + space["2"]
  const mode = useLayoutMode()
  const { t } = useT("map-ui")

  const reportsShown = useReportFilterStore((s) => s.enabled.size > 0)
  const layersOpen = useReportFilterStore((s) => s.layersOpen)
  const setLayersOpen = useReportFilterStore((s) => s.setLayersOpen)

  const popover = useLayersPopoverPresence(layersOpen)

  const onBrand = () => openBrandAbout()

  const brandPill = (
    <Pressable
      onPress={onBrand}
      accessibilityRole="button"
      accessibilityLabel={t("brand.home")}
      {...focusRingProps}
      style={(state) => [
        styles.logoPill,
        th.shadows.raised,
        webCursor(),
        webTransition,
        webHover(state) ? styles.hovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      <ChromeSurface kind="button" style={StyleSheet.absoluteFill} pointerEvents="none" />
      <Brand size={23} />
    </Pressable>
  )

  const layersButton = (
    <GlassButton
      accessibilityLabel={t("layers.toggle")}
      onPress={() => setLayersOpen(!layersOpen)}
      active={layersOpen}
    >
      <Icon
        icon={iconMap.Layers}
        size={HEADER_GLYPH_SIZE}
        color={
          layersOpen ? th.chrome.active.icon : reportsShown ? th.colors.action : th.colors.text2
        }
      />
    </GlassButton>
  )

  if (mode === "expanded") {
    return (
      <View style={[styles.rightColumn, { top: NAV_FOOTPRINT }]}>
        <View style={styles.columnActions}>
          <GlassButton accessibilityLabel={t("actions.locate")} onPress={onLocate}>
            <Icon icon={iconMap.Navigation} size={HEADER_GLYPH_SIZE} color={th.colors.text2} />
          </GlassButton>
          {layersButton}
          <MapThemeToggle variant="glass" />
        </View>

        {popover.mounted ? (
          <View style={styles.columnPopoverAnchor}>
            <LayersPopover isClosing={popover.isClosing} onClosed={popover.onClosed} />
          </View>
        ) : null}
      </View>
    )
  }

  return (
    <>
      <MapHeaderActions topInset={topInset} />

      <View style={[styles.topLeft, { top }]}>
        <View style={styles.topRow}>
          {brandPill}

          <GlassButton accessibilityLabel={t("actions.locate")} onPress={onLocate}>
            <Icon icon={iconMap.Navigation} size={HEADER_GLYPH_SIZE} color={th.colors.text2} />
          </GlassButton>

          {layersButton}
        </View>

        {popover.mounted ? (
          <View style={styles.popoverAnchor}>
            <LayersPopover isClosing={popover.isClosing} onClosed={popover.onClosed} />
          </View>
        ) : null}
      </View>
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  rightColumn: {
    position: "absolute",
    right: MAP_ACTIONS_RIGHT,
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: t.space["2"],
    zIndex: 1,
    elevation: 1,
    pointerEvents: "box-none",
  },
  columnActions: {
    gap: MAP_ACTION_GAP,
    pointerEvents: "box-none",
  },
  columnPopoverAnchor: {
    pointerEvents: "box-none",
  },
  topLeft: {
    position: "absolute",
    left: t.space["3"],
    right: t.space["3"],
    zIndex: 1,
    elevation: 1,
    pointerEvents: "box-none",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    pointerEvents: "box-none",
  },
  logoPill: {
    height: GLASS_CONTROL_SIZE,
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.button.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  popoverAnchor: {
    marginTop: t.space["2"],
  },
  hovered: {
    opacity: HOVERED_OPACITY,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },
}))
