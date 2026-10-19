/**
 * The seams differ only in host chrome and middle content; everything else lives here once because the
 * copies had already started to drift.
 */
import React, { useEffect, useRef, useState } from "react"
import { View, type StyleProp, type ViewStyle } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { Button } from "../primitives/Button"
import { useReverseLabel, reverseLabelText } from "../data"
import { useT } from "../i18n"
import { useNavStore, type Snap } from "../nav"
import type { LatLng } from "./LocationPicker.types"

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
  const label = useReverseLabel(point)

  return (
    <View style={[pickStepStyles.bar, style]}>
      <Text
        variant={hasPoint ? "headline" : "footnote"}
        color={hasPoint ? th.colors.text : th.colors.text2}
        style={pickStepStyles.echo}
        numberOfLines={1}
      >
        {hasPoint ? reverseLabelText(label.data, point) : t("pickStep.needPin")}
      </Text>
      <View style={pickStepStyles.actions}>
        <Button
          label={t("pickStep.cancel")}
          accessibilityLabel={t("pickStep.cancelA11y")}
          variant="secondary"
          onPress={onCancel}
          style={pickStepStyles.cancel}
        />
        <Button
          label={t("pickStep.confirm")}
          accessibilityLabel={t("pickStep.confirmA11y")}
          onPress={onConfirm}
          disabled={!hasPoint}
          style={pickStepStyles.confirm}
        />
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
    ...t.shadows.overlay,
  },
  echo: {
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    gap: t.space["3"],
  },
  cancel: { flex: 1 },
  confirm: { flex: 2 },
}))
