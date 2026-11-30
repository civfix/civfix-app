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
} from "../theme"
import { Icon, Text, iconMap, type LucideIcon } from "../typography"
import { ChromeSurface } from "../surface"
import { HeaderProfileButton } from "../bodies/HeaderProfileButton"
import { Brand, openBrandAbout } from "../primitives"
import { MapThemeToggle } from "./MapThemeToggle"
import { useTabBarStore } from "../shell/tabBarStore"
import { DOCK_RIDER_GAP, DOCK_SIDE_PAD } from "../shell/tabBarLogic"
import { LayersPopover, useLayersPopoverPresence } from "./LayersPopover"
import { FILTER_CATEGORIES, useReportFilterStore } from "./filterStore"
import { MapPreviewCard } from "./MapPreviewCard"
import { useMapPreview } from "./mapPreviewStore"
import { useT } from "../i18n"
import { HEADER_GLYPH_SIZE } from "../primitives/headerControls"
import { MAP_ACTION_GAP, MAP_ACTIONS_RIGHT, NAV_FOOTPRINT } from "../shell/expandedFramePlan"
import { GLASS_CONTROL_SIZE } from "./mapControlMetrics"

export interface MapControlsProps {
  topInset?: number
  unreadCount?: number
  onLocate: () => void
}

/**
 * The map's chrome: on a phone the wordmark pill top-left and the appearance switch beside the profile,
 * then what is shown (layers) and where you are (locate) stacked in one control down the right edge. On a
 * wide screen the top bar carries the wordmark and the account end, so only the stack stays on the map.
 */
export function MapControls({ topInset = 0, onLocate }: MapControlsProps) {
  const styles = useStyles()
  const mode = useLayoutMode()
  const expanded = mode === "expanded"
  const top = expanded ? NAV_FOOTPRINT : topInset + space["2"]

  const layersOpen = useReportFilterStore((s) => s.layersOpen)
  const popover = useLayersPopoverPresence(layersOpen)
  const preview = useMapPreview((s) => s.preview)
  const dockFootprint = useTabBarStore((s) => s.tabBarHeight)

  return (
    <>
      {expanded ? null : <BrandPill top={top} />}
      <View style={[styles.rightColumn, { top, right: expanded ? MAP_ACTIONS_RIGHT : DOCK_SIDE_PAD }]}>
        {expanded ? null : (
          <View style={styles.accountRow}>
            <MapThemeToggle variant="overlay" />
            <HeaderProfileButton surface="overlay" />
          </View>
        )}
        <View style={styles.stackRow}>
          <MapControlStack onLocate={onLocate} />
          {popover.mounted ? (
            <LayersPopover isClosing={popover.isClosing} onClosed={popover.onClosed} />
          ) : null}
        </View>
        {popover.mounted ? null : <NothingShownNotice />}
      </View>
      {!expanded && preview && dockFootprint > 0 ? (
        <MapPreviewCard preview={preview} bottom={dockFootprint + DOCK_RIDER_GAP} />
      ) : null}
    </>
  )
}

function BrandPill({ top }: { top: number }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  return (
    <Pressable
      onPress={openBrandAbout}
      accessibilityRole="button"
      accessibilityLabel={t("brand.home")}
      {...focusRingProps}
      style={(state) => [
        styles.brandPill,
        { top },
        th.shadows.raised,
        webCursor(),
        webTransition,
        state.pressed || webHover(state) ? styles.brandPressed : null,
      ]}
    >
      <ChromeSurface kind="button" style={[StyleSheet.absoluteFill, styles.noPointer]} />
      <Brand size={BRAND_SIZE} />
    </Pressable>
  )
}

/**
 * Hidden layers are hidden data, so the map says how many are off instead of leaving the layers dot as the
 * only hint; with everything off, an empty map would otherwise read as an area with no reports.
 */
function NothingShownNotice() {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const hidden = useReportFilterStore(
    (s) => (s.eventsEnabled ? 0 : 1) + FILTER_CATEGORIES.filter((c) => !s.enabled.has(c)).length,
  )
  const showAll = useReportFilterStore((s) => s.showAll)
  if (hidden === 0) return null
  const all = hidden === FILTER_CATEGORIES.length + 1
  return (
    <View style={[styles.notice, th.shadows.raised]} accessibilityLiveRegion="polite">
      <ChromeSurface kind="button" style={[StyleSheet.absoluteFill, styles.noPointer]} />
      <Text variant="footnote" color={th.colors.text}>
        {all ? t("layers.noneShown") : t("layers.someHidden", { count: hidden })}
      </Text>
      <Pressable
        onPress={showAll}
        accessibilityRole="button"
        accessibilityLabel={t("layers.showAllA11y")}
        hitSlop={8}
        {...focusRingProps}
        style={(state) => [styles.noticeAction, webCursor(), webHover(state) || state.pressed ? styles.cellActive : null]}
      >
        <Text variant="footnoteStrong" color={th.colors.text}>
          {t("layers.showAll")}
        </Text>
      </Pressable>
    </View>
  )
}

function MapControlStack({ onLocate }: { onLocate: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const layersOpen = useReportFilterStore((s) => s.layersOpen)
  const setLayersOpen = useReportFilterStore((s) => s.setLayersOpen)
  const filtered = useReportFilterStore(
    (s) => !s.eventsEnabled || FILTER_CATEGORIES.some((c) => !s.enabled.has(c)),
  )
  const onLayers = () => {
    useMapPreview.getState().clear()
    setLayersOpen(!layersOpen)
  }
  return (
    <View style={[styles.stack, th.shadows.raised]}>
      <ChromeSurface kind="button" style={[StyleSheet.absoluteFill, styles.noPointer]} />
      <StackCell
        icon={iconMap.Layers}
        label={filtered ? t("layers.toggleFiltered") : t("layers.toggle")}
        onPress={onLayers}
        selected={layersOpen}
        expanded={layersOpen}
        dot={filtered}
      />
      <View style={styles.stackRule} />
      <StackCell icon={iconMap.Navigation} label={t("actions.locate")} onPress={onLocate} />
    </View>
  )
}

function StackCell({
  icon,
  label,
  onPress,
  selected = false,
  expanded,
  dot = false,
}: {
  icon: LucideIcon
  label: string
  onPress: () => void
  selected?: boolean
  expanded?: boolean
  dot?: boolean
}) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      {...focusRingProps}
      style={(state) => [
        styles.cell,
        webCursor(),
        webTransition,
        selected ? styles.cellSelected : state.pressed || webHover(state) ? styles.cellActive : null,
      ]}
    >
      <Icon icon={icon} size={HEADER_GLYPH_SIZE} color={selected ? th.chrome.active.icon : th.colors.text2} />
      {/* Hidden layers are hidden data: the dot says the map is not showing everything. */}
      {dot ? <View style={[styles.dot, styles.noPointer]} /> : null}
    </Pressable>
  )
}

const DOT = 8
const BRAND_SIZE = 23

const useStyles = makeThemedStyles((t) => ({
  rightColumn: {
    position: "absolute",
    alignItems: "flex-end",
    gap: MAP_ACTION_GAP,
    zIndex: 1,
    elevation: 1,
    pointerEvents: "box-none",
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: MAP_ACTION_GAP,
    pointerEvents: "box-none",
  },
  brandPill: {
    position: "absolute",
    left: DOCK_SIDE_PAD,
    height: GLASS_CONTROL_SIZE,
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.button.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    zIndex: 1,
    elevation: 1,
  },
  brandPressed: {
    opacity: 0.86,
  },
  stackRow: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: MAP_ACTION_GAP,
    pointerEvents: "box-none",
  },
  stack: {
    width: GLASS_CONTROL_SIZE,
    borderRadius: GLASS_CONTROL_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.button.border,
    overflow: "hidden",
  },
  stackRule: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: t.space["2"],
    backgroundColor: t.colors.separator,
  },
  cell: {
    width: GLASS_CONTROL_SIZE,
    height: GLASS_CONTROL_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  cellActive: {
    backgroundColor: t.colors.fill,
  },
  cellSelected: {
    backgroundColor: t.chrome.active.fill,
  },
  dot: {
    position: "absolute",
    top: t.space["2"],
    right: t.space["2"],
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: t.colors.action,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    minHeight: GLASS_CONTROL_SIZE,
    paddingLeft: t.space["4"],
    paddingRight: t.space["1"],
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.button.border,
    overflow: "hidden",
  },
  noticeAction: {
    minHeight: GLASS_CONTROL_SIZE - t.space["2"],
    justifyContent: "center",
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.pill,
  },
  noPointer: {
    pointerEvents: "none",
  },
}))
