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
import { Brand, GlassButton, Avatar, openBrandAbout } from "../primitives"
import { Text, Icon, iconMap } from "../typography"
import { BlurSurface } from "../surface"
import { useNavStore } from "../nav"
import { useAuthState, useRequireAuth } from "../data"
import { LayersPopover, useLayersPopoverPresence } from "./LayersPopover"
import { MapHeaderActions } from "./MapHeaderActions"
import { NotificationsButton } from "../bodies/NotificationsButton"
import { useReportFilterStore } from "./filterStore"
import { MapPreviewCard } from "./MapPreviewCard"
import { useMapPreview } from "./mapPreviewStore"
import { useTabBarStore } from "../shell/tabBarStore"
import { useT } from "../i18n"
import { HEADER_AVATAR_SIZE, HEADER_GLYPH_SIZE } from "../primitives/headerControls"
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
  const preview = useMapPreview((s) => s.preview)
  const tabBarHeight = useTabBarStore((s) => s.tabBarHeight)

  const onBrand = () => openBrandAbout()

  const brandPill = (
    <Pressable
      onPress={onBrand}
      accessibilityRole="button"
      accessibilityLabel={t("brand.home")}
      {...focusRingProps}
      style={(state) => [
        styles.logoPill,
        th.shadows.s2,
        webCursor(),
        webTransition,
        webHover(state) ? styles.hovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      <BlurSurface kind="button" style={StyleSheet.absoluteFill} pointerEvents="none" />
      <Brand size={23} />
    </Pressable>
  )

  const layersButton = (
    <GlassButton
      accessibilityLabel={t("layers.toggle")}
      onPress={() => {
        useMapPreview.getState().clear()
        setLayersOpen(!layersOpen)
      }}
      active={layersOpen}
    >
      <Icon
        icon={iconMap.Layers}
        size={HEADER_GLYPH_SIZE}
        color={
          layersOpen ? th.glass.active.icon : reportsShown ? th.glass.on : th.colors.neutral.ink2
        }
      />
    </GlassButton>
  )

  if (mode === "expanded") {
    return (
      <View style={[styles.topBar, { top }]}>
        <View style={styles.topActions}>
          <GlassButton accessibilityLabel={t("actions.locate")} onPress={onLocate}>
            <Icon
              icon={iconMap.Navigation}
              size={HEADER_GLYPH_SIZE}
              color={th.colors.neutral.ink2}
            />
          </GlassButton>
          {layersButton}
          <NotificationsButton variant="map-glass" />
          <ProfileEntry />
        </View>

        {popover.mounted ? (
          <View style={styles.topPopoverAnchor}>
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
            <Icon
              icon={iconMap.Navigation}
              size={HEADER_GLYPH_SIZE}
              color={th.colors.neutral.ink2}
            />
          </GlassButton>

          {layersButton}
        </View>

        {popover.mounted ? (
          <View style={styles.popoverAnchor}>
            <LayersPopover isClosing={popover.isClosing} onClosed={popover.onClosed} />
          </View>
        ) : null}
      </View>

      {preview && tabBarHeight > 0 ? (
        <MapPreviewCard preview={preview} bottom={tabBarHeight + space["1"]} />
      ) : null}
    </>
  )
}

function ProfileEntry() {
  const styles = useStyles()
  const th = useTheme()
  const { user, isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const { t } = useT("map-ui")
  const { t: tNav } = useT("nav")

  if (isPending) return null

  if (!isAuthenticated) {
    return (
      <Pressable
        onPress={() => requireAuth(() => useNavStore.getState().push({ kind: "profile" }))}
        accessibilityRole="button"
        accessibilityLabel={t("profile.signIn")}
        hitSlop={6}
        {...focusRingProps}
        style={(state) => [
          styles.signInPill,
          th.shadows.s2,
          webCursor(),
          webTransition,
          webHover(state) ? styles.hovered : null,
          state.pressed ? styles.pressed : null,
        ]}
      >
        <BlurSurface kind="button" style={StyleSheet.absoluteFill} pointerEvents="none" />
        <Text style={styles.signInText}>{t("profile.signIn")}</Text>
      </Pressable>
    )
  }

  return (
    <View>
      <Pressable
        onPress={() => useNavStore.getState().push({ kind: "profile" })}
        accessibilityRole="button"
        accessibilityLabel={t("profile.open")}
        hitSlop={6}
        {...focusRingProps}
        style={(state) => [
          styles.profileWrap,
          th.shadows.s2,
          webCursor(),
          webTransition,
          webHover(state) ? styles.hovered : null,
          state.pressed ? styles.pressed : null,
        ]}
      >
        <Avatar
          name={user?.displayName ?? tNav("fallback_you")}
          photoUrl={user?.avatarUrl ?? null}
          seed={user?.id}
          size={HEADER_AVATAR_SIZE}
        />
      </Pressable>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  topBar: {
    position: "absolute",
    right: t.space["3"],
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "flex-end",
    zIndex: 1,
    elevation: 1,
    pointerEvents: "box-none",
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    pointerEvents: "box-none",
  },
  topPopoverAnchor: {
    position: "absolute",
    top: GLASS_CONTROL_SIZE + t.space["2"],
    right: 0,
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
    borderColor: t.glass.button.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  popoverAnchor: {
    marginTop: t.space["2"],
  },
  profileWrap: {
    width: HEADER_AVATAR_SIZE,
    height: HEADER_AVATAR_SIZE,
    borderRadius: HEADER_AVATAR_SIZE / 2,
  },
  signInPill: {
    height: GLASS_CONTROL_SIZE,
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.glass.button.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  signInText: {
    fontFamily: t.fontFamily.bodyBold,
    fontSize: 14,
    color: t.colors.text,
  },
  hovered: {
    opacity: HOVERED_OPACITY,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },
}))
