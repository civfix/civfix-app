import React, { useCallback, useEffect, useRef, useState } from "react"
import { StyleSheet, View, useWindowDimensions } from "react-native"
import { makeThemedStyles, useAppearancePreference, useTheme } from "../theme"
import { Icon, iconMap, Text } from "../typography"
import { AnchoredPopover, GlassButton, useMenuCardSize, usePopoverAnchor, type AnchorRect } from "../primitives"
import { menuOrigin, useMenuMotion } from "../primitives/menuMotion"
import { ChromeSurface } from "../surface"
import { HEADER_GLYPH_SIZE } from "../primitives/headerControls"
import { HeaderIconButton } from "../bodies/HeaderIconButton"
import { AppearanceOptionList } from "../bodies/AppearanceOptionList"
import { useT } from "../i18n"
import { themeMenuFrame } from "./themeMenuPlacement"

export interface MapThemeToggleProps {
  /** `glass` in the expanded top bar beside the bell; `overlay` on the phone map beside the avatar. */
  variant: "overlay" | "glass"
}

/** The one-tap appearance switch the map has always carried; the same choice also lives in Settings. */
export function MapThemeToggle({ variant }: MapThemeToggleProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const { t: tAppearance } = useT("appearance-settings")
  const [open, setOpen] = useState(false)
  const preference = useAppearancePreference()
  const lastPreference = useRef(preference)
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions()
  const [anchorRect, setAnchorRect] = useState<AnchorRect | null>(null)
  const pendingOpen = useRef(false)
  const onMeasured = useCallback((rect: AnchorRect) => {
    setAnchorRect(rect)
    if (!pendingOpen.current) return
    pendingOpen.current = false
    setOpen(true)
  }, [])
  const { ref: anchorRef, measure } = usePopoverAnchor(onMeasured)
  const { size: cardSize, onLayout: onCardLayout, reset: resetCardSize } = useMenuCardSize()
  const close = useCallback(() => {
    pendingOpen.current = false
    setOpen(false)
  }, [])
  const measuring = anchorRect === null || cardSize === null
  const motion = useMenuMotion({ visible: open, ready: !measuring })
  const rendered = motion.rendered
  useEffect(() => {
    resetCardSize()
  }, [rendered, resetCardSize])

  useEffect(() => {
    if (lastPreference.current === preference) return
    lastPreference.current = preference
    close()
  }, [preference, close])

  useEffect(() => {
    measure()
  }, [measure, viewportWidth, viewportHeight])

  const toggle = useCallback(() => {
    if (open) {
      close()
      return
    }
    pendingOpen.current = true
    measure()
  }, [open, measure, close])

  const label = t("appearance.toggle")
  const frame = anchorRect
    ? themeMenuFrame({
        anchor: anchorRect,
        viewportWidth,
        margin: th.space["3"],
        gap: th.space["2"],
      })
    : null
  const origin = menuOrigin(
    anchorRect,
    frame && cardSize
      ? { left: viewportWidth - frame.right - frame.width, top: frame.top, ...cardSize }
      : null,
  )

  return (
    <View ref={anchorRef} onLayout={measure}>
      {variant === "glass" ? (
        <GlassButton accessibilityLabel={label} onPress={toggle} active={open} expanded={open}>
          <Icon icon={iconMap.SunMoon} size={HEADER_GLYPH_SIZE} color={th.colors.text2} />
        </GlassButton>
      ) : (
        <HeaderIconButton
          icon="SunMoon"
          label={label}
          onPress={toggle}
          surface="overlay"
          expanded={open}
        />
      )}

      <AnchoredPopover
        motion={motion}
        origin={origin}
        onClose={close}
        dismissLabel={t("appearance.dismiss")}
        onCardLayout={onCardLayout}
        cardStyle={[styles.popover, frame]}
      >
        <ChromeSurface kind="popover" style={[styles.card, th.shadows.overlay]}>
          <Text variant="headline" style={styles.cardTitle}>
            {tAppearance("title")}
          </Text>
          <AppearanceOptionList />
        </ChromeSurface>
      </AnchoredPopover>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  popover: {
    position: "absolute",
  },
  card: {
    alignSelf: "stretch",
    borderRadius: t.radius.md,
    paddingHorizontal: t.space["3"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["1"],
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.popover.border,
  },
  cardTitle: {
    paddingHorizontal: t.space["1"],
  },
}))
