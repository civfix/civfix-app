/**
 * The seams differ only in host chrome and middle content; everything else lives here once because the
 * copies had already started to drift.
 */
import { coordsLabel } from "@civfix/contract"
import React, { useEffect, useRef, useState } from "react"
import { View, Pressable, type StyleProp, type ViewStyle } from "react-native"
import { webCursorPointer, focusRingProps, makeThemedStyles, useTheme } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useT } from "../i18n"
import { useNavStore, type Snap } from "../nav"
import type { LatLng } from "./LocationPicker.types"

const ACTION_BUTTON_HEIGHT = 48

/**
 * Keyed only on `visible`: a seam that also reacts to another flip (the web seam's `mapRegistered`) must
 * keep that in its own effect, or the sheet is restored then re-collapsed mid-pick.
 */
export function usePickStepSheetSnap(visible: boolean): void {
  const restoreSnapRef = useRef<Snap | null>(null)
  useEffect(() => {
    if (!visible) return
    const nav = useNavStore.getState()
    restoreSnapRef.current = nav.snap === 0 ? 1 : nav.snap
    nav.setSnap(0)
    return () => {
      const snap = restoreSnapRef.current
      restoreSnapRef.current = null
      if (snap != null) useNavStore.getState().setSnap(snap)
    }
  }, [visible])
}

export function usePickStepAddressQuery(visible: boolean): [string, (next: string) => void] {
  const [addrQuery, setAddrQuery] = useState("")
  useEffect(() => {
    if (visible) setAddrQuery("")
  }, [visible])
  return [addrQuery, setAddrQuery]
}

export interface PickStepBottomBarProps {
  point: LatLng | null
  onConfirm: () => void
  onCancel: () => void
  /** Positioning only; the card look lives here. */
  style?: StyleProp<ViewStyle>
}

export function PickStepBottomBar({ point, onConfirm, onCancel, style }: PickStepBottomBarProps) {
  const pickStepStyles = usePickStepStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const hasPoint = point != null

  return (
    <View style={[pickStepStyles.bar, style]}>
      <Text variant="caption" style={[pickStepStyles.echo, hasPoint ? pickStepStyles.echoCoords : null]} numberOfLines={1}>
        {hasPoint ? coordsLabel(point) : t("pickStep.needPin")}
      </Text>
      <View style={pickStepStyles.actions}>
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel={t("pickStep.cancelA11y")}
          {...focusRingProps}
          style={({ pressed }) => [
            pickStepStyles.cancelBtn,
            webCursorPointer,
            pressed ? pickStepStyles.pressed : null,
          ]}
        >
          <Text variant="headline" style={pickStepStyles.cancelText}>{t("pickStep.cancel")}</Text>
        </Pressable>
        <Pressable
          onPress={onConfirm}
          disabled={!hasPoint}
          accessibilityRole="button"
          accessibilityLabel={t("pickStep.confirmA11y")}
          accessibilityState={{ disabled: !hasPoint }}
          {...focusRingProps}
          style={({ pressed }) => [
            pickStepStyles.confirmBtn,
            webCursorPointer,
            !hasPoint ? pickStepStyles.confirmDisabled : th.shadows.pin,
            pressed && hasPoint ? pickStepStyles.pressed : null,
          ]}
        >
          <Icon
            icon={iconMap.Check}
            size="sm"
            color={hasPoint ? th.colors.onAction : th.colors.text3}
          />
          <Text variant="headline"
            style={[
              pickStepStyles.confirmText,
              { color: hasPoint ? th.colors.onAction : th.colors.text3 },
            ]}
          >
            {t("pickStep.confirm")}
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const usePickStepStyles = makeThemedStyles((t) => ({
  bar: {
    padding: t.space["3"],
    gap: t.space["3"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
    ...t.shadows.raised,
  },
  echo: {
    color: t.colors.text2,
    textAlign: "center",
  },
  echoCoords: {
    fontFamily: t.fontFamily.mono,
  },
  actions: {
    flexDirection: "row",
    gap: t.space["3"],
  },
  cancelBtn: {
    flex: 1,
    height: ACTION_BUTTON_HEIGHT,
    borderRadius: t.radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.surface,
    borderWidth: 1.5,
    borderColor: t.colors.outline,
  },
  cancelText: {
    color: t.colors.text,
  },
  confirmBtn: {
    flex: 2,
    height: ACTION_BUTTON_HEIGHT,
    borderRadius: t.radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
    backgroundColor: t.colors.action,
  },
  confirmDisabled: {
    backgroundColor: t.colors.separator,
  },
  confirmText: {
  },
  pressed: { opacity: 0.9 },
}))
