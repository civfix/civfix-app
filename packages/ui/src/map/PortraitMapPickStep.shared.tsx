/**
 * The seams differ only in host chrome and middle content; everything else lives here once because the
 * copies had already started to drift.
 */
import React, { useEffect, useRef, useState } from "react"
import { View, type StyleProp, type ViewStyle } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { Button } from "../primitives/Button"
import { coordsLabel, isLocatedPrecision } from "@civfix/contract"
import { useResolveAddress, resolvedAddressValue } from "../data"
import { applyNearPrefix } from "../bodies/addressRowModel"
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
  const { t: tAddress } = useT("address")
  const resolution = resolvedAddressValue(useResolveAddress(point))
  // The bar must name the spot as exactly as the report will: a street address when one resolves, never a
  // bare city, and the coordinates (in the reading face) when nothing street-level comes back.
  const street =
    resolution?.address && isLocatedPrecision(resolution.precision)
      ? applyNearPrefix(resolution.address, resolution.precision, (line) => tAddress("row.near", { address: line }))
      : null

  return (
    <View style={[pickStepStyles.bar, style]}>
      {hasPoint && street ? (
        <Text variant="headline" style={pickStepStyles.echo} numberOfLines={2}>
          {street}
        </Text>
      ) : (
        <Text variant="footnote" color={th.colors.text2} style={pickStepStyles.echo} numberOfLines={1}>
          {hasPoint ? coordsLabel(point) : t("pickStep.needPin")}
        </Text>
      )}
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
