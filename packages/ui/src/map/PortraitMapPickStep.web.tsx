import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { View, type ViewStyle } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useT } from "../i18n"
import { AddressSearch, type AddressPick } from "../bodies/AddressSearch"
import { useResetOnOpen } from "../primitives/useModalClosed"
import { LocationPicker } from "./LocationPicker"
import { useLocationPick, type PickDraft } from "./locationPickStore"
import type { LatLng } from "./LocationPicker.types"
import {
  PickStepBottomBar,
  usePickStepAddressQuery,
  usePickStepSheetSnap,
} from "./PortraitMapPickStep.shared"
import { INLINE_PICK_HEIGHT, type PortraitMapPickStepProps } from "./PortraitMapPickStep.types"

/** RN's style types stop at "absolute"; react-native-web hands "fixed" straight to CSS. */
const WEB_FIXED_POSITION = { position: "fixed" } as unknown as Pick<ViewStyle, "position">
/** Above the web shell and its sheet, since the step is portalled to the document body. */
const PICK_STEP_Z_INDEX = 1000

export function PortraitMapPickStep({
  visible,
  value,
  initialCenter,
  centerSettled,
  onConfirm,
  onCancel,
  pin,
  inert = false,
}: PortraitMapPickStepProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const live = visible && !inert
  const mapRegistered = useLocationPick((s) => s.mapRegistered)
  const draft = useLocationPick((s) => s.draft)
  const [localPoint, setLocalPoint] = useState<LatLng | null>(value)
  useResetOnOpen(live, () => setLocalPoint(value ?? null))

  const onConfirmRef = useRef(onConfirm)
  const onCancelRef = useRef(onCancel)
  const pinRef = useRef(pin)

  const pointRef = useRef<LatLng | null>(value ?? null)
  // The seed below runs on the open edge only, reading whatever value the parent holds at that moment.
  const valueRef = useRef(value)
  useLayoutEffect(() => {
    onConfirmRef.current = onConfirm
    onCancelRef.current = onCancel
    pinRef.current = pin
    valueRef.current = value
  })

  usePickStepSheetSnap(live)

  useEffect(() => {
    if (!live) return
    pointRef.current = valueRef.current ?? null
  }, [live])

  useEffect(() => {
    if (!live || !mapRegistered) return
    useLocationPick.getState().start((pointRef.current as PickDraft | null) ?? null, pinRef.current)
    return () => {
      useLocationPick.getState().cancel()
    }
  }, [live, mapRegistered])

  useEffect(() => {
    if (!live || !mapRegistered) return
    useLocationPick.getState().setPin(pin)
  }, [live, mapRegistered, pin])

  const point: LatLng | null = mapRegistered ? draft ?? localPoint ?? value : localPoint

  const [addrQuery, setAddrQuery] = usePickStepAddressQuery(live)

  useEffect(() => {
    if (draft) pointRef.current = draft
  }, [draft])

  const onPickPlace = useCallback(
    (place: AddressPick) => {
      pointRef.current = { lat: place.lat, lng: place.lng }
      if (mapRegistered) useLocationPick.getState().setDraft(place.lat, place.lng)
      else setLocalPoint({ lat: place.lat, lng: place.lng })
    },
    [mapRegistered],
  )
  const onInlineChange = useCallback((lat: number, lng: number) => {
    pointRef.current = { lat, lng }
    setLocalPoint({ lat, lng })
  }, [])

  const confirm = useCallback(() => {
    const p = mapRegistered ? useLocationPick.getState().draft ?? pointRef.current : localPoint
    if (!p) return
    onConfirmRef.current(p.lat, p.lng)
  }, [mapRegistered, localPoint])
  const cancel = useCallback(() => onCancelRef.current(), [])

  const topBarRef = useRef<View>(null)
  const [inlineHeight, setInlineHeight] = useState<number | null>(null)

  useEffect(() => {
    if (!live) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    // Only a keyboard opener moves focus into the search: on a phone a focused input raises the soft
    // keyboard over the map the step exists to show.
    if (opener?.matches(":focus-visible")) {
      const topBar = topBarRef.current as unknown as HTMLElement | null
      topBar?.querySelector("input")?.focus()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return
      e.preventDefault()
      onCancelRef.current()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      if (opener?.isConnected) opener.focus()
    }
  }, [live])

  if (!live || typeof document === "undefined") return null

  const chrome = (
    <View style={[styles.host, mapRegistered ? null : styles.hostOpaque]} pointerEvents="box-none">
      <View ref={topBarRef} style={styles.topBar} pointerEvents="auto">
        <View style={styles.titleRow}>
          <Icon icon={iconMap.MapPin} size="sm" color={th.colors.action} />
          <Text variant="headline" style={styles.title} numberOfLines={1}>
            {t("pickStep.title")}
          </Text>
        </View>
        <AddressSearch value={addrQuery} onChangeText={setAddrQuery} onPick={onPickPlace} />
      </View>

      {mapRegistered ? (
        <View style={styles.spacer} pointerEvents="box-none" />
      ) : (
        <View
          style={styles.inlineWrap}
          pointerEvents="auto"
          onLayout={(e) => setInlineHeight(Math.round(e.nativeEvent.layout.height))}
        >
          <LocationPicker
            value={localPoint}
            onChange={onInlineChange}
            initialCenter={initialCenter ?? undefined}
            centerSettled={centerSettled}
            mode="standalone"
            height={inlineHeight ?? INLINE_PICK_HEIGHT}
            pin={pin}
          />
        </View>
      )}

      <View pointerEvents="auto">
        <PickStepBottomBar point={point} onConfirm={confirm} onCancel={cancel} style={styles.bottomBar} />
      </View>
    </View>
  )

  return createPortal(chrome, document.body)
}

const useStyles = makeThemedStyles((t) => ({
  host: {
    ...WEB_FIXED_POSITION,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "space-between",
    zIndex: PICK_STEP_Z_INDEX,
  },
  topBar: {
    margin: t.space["3"],
    marginTop: t.space["4"],
    padding: t.space["3"],
    gap: t.space["2"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
    ...t.shadows.raised,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  title: {
    flex: 1,
    color: t.colors.text,
  },
  // Without the main map behind it the step brings its own map, so it covers the form it was opened from.
  hostOpaque: {
    backgroundColor: t.colors.bg,
  },
  spacer: { flex: 1 },
  inlineWrap: {
    flex: 1,
    marginHorizontal: t.space["3"],
  },
  bottomBar: {
    margin: t.space["3"],
    marginBottom: t.space["4"],
  },
}))
