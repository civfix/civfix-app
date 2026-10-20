import { coordsLabel } from "@civfix/contract"
import * as React from "react"
import maplibregl from "maplibre-gl"
import { shadowSchemes } from "@civfix/tokens"
import { useTheme, EASE_STANDARD_CSS, type ColorSchemeName, type Theme } from "../theme"
import { useT } from "../i18n"
import { useCartoApiKey } from "../data"
import { rasterMapStyle, DEFAULT_ATTRIBUTION } from "./mapStyle"
import {
  PICKER_EASE_MS,
  PICKER_ZOOM,
  PICKER_HEIGHT,
  pickerSurface,
  type LatLng,
  type LocationPickerProps,
} from "./LocationPicker.types"
import { useLocationPick } from "./locationPickStore"
import { pinAppearanceFor } from "./pins"
import { applyPinElementTheme, makePinElement } from "./pins/pinElement.web"

/** Below this the marker already sits on the value, so an echo of the picker's own change does not ease. */
const MARKER_MOVED_EPSILON_DEG = 1e-6
const SAME_PICK_POINT_EPSILON_DEG = 1e-9
const RESET_TRANSITION_PROPS = ["opacity", "background-color", "border-color", "transform"]

function InlineLocationPicker({
  value,
  onChange,
  initialCenter,
  centerSettled,
  height = PICKER_HEIGHT,
  pin,
}: LocationPickerProps) {
  const { t } = useT("map-ui")
  const th = useTheme()
  const styles = React.useMemo(() => makeStyles(th), [th])
  const themeRef = React.useRef(th)
  const pinFill = pinAppearanceFor(pin, th.scheme).fill
  const pinFillRef = React.useRef(pinFill)
  const cartoApiKey = useCartoApiKey()
  const cartoApiKeyRef = React.useRef(cartoApiKey)
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const mapRef = React.useRef<maplibregl.Map | null>(null)
  const markerRef = React.useRef<maplibregl.Marker | null>(null)
  const styleSchemeRef = React.useRef<ColorSchemeName | null>(null)
  const onChangeRef = React.useRef(onChange)
  const [placed, setPlaced] = React.useState<boolean>(value != null)
  const valueRef = React.useRef(value)
  React.useLayoutEffect(() => {
    themeRef.current = th
    pinFillRef.current = pinFill
    cartoApiKeyRef.current = cartoApiKey
    onChangeRef.current = onChange
    valueRef.current = value
  })

  const seedRef = React.useRef<LatLng | null>(null)
  if (seedRef.current == null) seedRef.current = value ?? initialCenter ?? null
  const cameraSeed = seedRef.current

  const ensureMarker = React.useCallback(
    (map: maplibregl.Map, lngLat: maplibregl.LngLatLike): maplibregl.Marker => {
      const existing = markerRef.current
      if (existing) return existing
      const marker = new maplibregl.Marker({
        element: makePinElement(themeRef.current, pinFillRef.current),
        anchor: "bottom",
        draggable: true,
      })
        .setLngLat(lngLat)
        .addTo(map)
      marker.on("dragend", () => {
        const ll = marker.getLngLat()
        onChangeRef.current(ll.lat, ll.lng)
      })
      markerRef.current = marker
      return marker
    },
    [],
  )

  React.useEffect(() => {
    if (mapRef.current || !containerRef.current || !cameraSeed) return
    const start: [number, number] = [cameraSeed.lng, cameraSeed.lat]

    styleSchemeRef.current = themeRef.current.scheme
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: rasterMapStyle(DEFAULT_ATTRIBUTION, {
        cartoApiKey: cartoApiKeyRef.current,
        scheme: themeRef.current.scheme,
      }) as maplibregl.StyleSpecification,
      center: start,
      zoom: PICKER_ZOOM,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    })
    map.touchZoomRotate.disableRotation()
    map.keyboard.disableRotation()
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right")

    if (valueRef.current) ensureMarker(map, start)

    map.on("click", (e) => {
      ensureMarker(map, e.lngLat).setLngLat(e.lngLat)
      onChangeRef.current(e.lngLat.lat, e.lngLat.lng)
      setPlaced(true)
    })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [cameraSeed, ensureMarker])

  React.useEffect(() => {
    const marker = markerRef.current
    if (marker) applyPinElementTheme(marker.getElement(), th, pinFill)
  }, [th, pinFill])

  React.useEffect(() => {
    const map = mapRef.current
    if (!map || styleSchemeRef.current === th.scheme) return
    styleSchemeRef.current = th.scheme
    map.setStyle(
      rasterMapStyle(DEFAULT_ATTRIBUTION, {
        cartoApiKey: cartoApiKeyRef.current,
        scheme: th.scheme,
      }) as maplibregl.StyleSpecification,
    )
  }, [th.scheme])

  React.useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!value) {
      markerRef.current?.remove()
      markerRef.current = null
      setPlaced(false)
      return
    }
    setPlaced(true)
    const marker = ensureMarker(map, [value.lng, value.lat])
    const current = marker.getLngLat()
    if (
      Math.abs(current.lat - value.lat) > MARKER_MOVED_EPSILON_DEG ||
      Math.abs(current.lng - value.lng) > MARKER_MOVED_EPSILON_DEG
    ) {
      marker.setLngLat([value.lng, value.lat])
      map.easeTo({
        center: [value.lng, value.lat],
        zoom: Math.max(map.getZoom(), PICKER_ZOOM),
        duration: PICKER_EASE_MS,
      })
    }
  }, [value, ensureMarker])


  if (!cameraSeed) {
    if (pickerSurface(cameraSeed, centerSettled) === "search") {
      return (
        <div style={{ ...styles.wrap, ...styles.pending, height }} role="status">
          {t("hint.search_address")}
        </div>
      )
    }
    return (
      <div style={{ ...styles.wrap, ...styles.pending, height }} role="status" aria-busy>
        {t("hint.pending")}
      </div>
    )
  }

  return (
    <div style={{ ...styles.wrap, height }}>
      <div
        ref={containerRef}
        style={styles.canvas}
        role="region"
        aria-label={t("a11y.picker")}
      />
      <div style={styles.hint}>{placed ? t("hint.move") : t("hint.place")}</div>
    </div>
  )
}

function samePickPoint(a: LatLng, b: LatLng): boolean {
  return Math.abs(a.lat - b.lat) < SAME_PICK_POINT_EPSILON_DEG && Math.abs(a.lng - b.lng) < SAME_PICK_POINT_EPSILON_DEG
}

function MainMapLocationPicker({ value, onChange, onClear, pin, headless = false }: LocationPickerProps) {
  const { t } = useT("map-ui")
  const th = useTheme()
  const styles = React.useMemo(() => makeStyles(th), [th])
  const draft = useLocationPick((s) => s.draft)

  const onChangeRef = React.useRef(onChange)
  const onClearRef = React.useRef(onClear)
  const pinRef = React.useRef(pin)
  const valueRef = React.useRef(value)
  React.useLayoutEffect(() => {
    onChangeRef.current = onChange
    onClearRef.current = onClear
    pinRef.current = pin
    valueRef.current = value
  })

  React.useEffect(() => {
    useLocationPick.getState().start(valueRef.current ?? null, pinRef.current)
    return () => {
      useLocationPick.getState().cancel()
    }
  }, [])

  React.useEffect(() => {
    useLocationPick.getState().setPin(pin)
  }, [pin])

  React.useEffect(() => {
    if (!draft) return
    const current = valueRef.current
    if (current && samePickPoint(draft, current)) return
    onChangeRef.current(draft.lat, draft.lng)
  }, [draft])

  React.useEffect(() => {
    if (!value) {
      // The host cleared its point (its own reset control), so the main map drops its pin too.
      if (useLocationPick.getState().draft) useLocationPick.getState().start(null, pinRef.current)
      return
    }
    const current = useLocationPick.getState().draft
    if (current && samePickPoint(current, value)) return
    useLocationPick.getState().setDraft(value.lat, value.lng)
  }, [value])

  const point = draft ?? value ?? null

  const onReset = React.useCallback(() => {
    useLocationPick.getState().start(null, pinRef.current)
    onClearRef.current?.()
  }, [])

  const [resetHovered, setResetHovered] = React.useState(false)

  if (headless) return null
  return (
    <div style={styles.overlay}>
      <div style={styles.overlayRow}>
        <span style={styles.overlayLead}>
          <span style={styles.overlayIcon} aria-hidden>
            <span style={styles.overlayDot} />
          </span>
          <span style={styles.overlayInstruction}>
            {point ? t("hint.moveMainMap") : t("hint.place")}
          </span>
        </span>
        <button
          type="button"
          onClick={onReset}
          disabled={point == null}
          data-focus-ring=""
          onPointerEnter={(e) => {
            if (e.pointerType !== "touch") setResetHovered(true)
          }}
          onPointerLeave={() => setResetHovered(false)}
          onPointerCancel={() => setResetHovered(false)}
          style={{
            ...styles.overlayReset,
            ...(resetHovered && point != null ? styles.overlayResetHovered : null),
            ...(point == null ? styles.overlayResetDisabled : null),
          }}
        >
          {t("actions.reset")}
        </button>
      </div>
      <div style={styles.overlayCoord}>
        {point ? coordsLabel(point) : t("hint.empty")}
      </div>
    </div>
  )
}

export function LocationPicker(props: LocationPickerProps) {
  const mapRegistered = useLocationPick((s) => s.mapRegistered)
  if (props.mode === "main-map" && mapRegistered) {
    return <MainMapLocationPicker {...props} />
  }
  return <InlineLocationPicker {...props} />
}

function makeStyles(t: Theme): Record<string, React.CSSProperties> {
  return {

    wrap: {
      position: "relative",
      width: "100%",
      borderRadius: t.radius.lg,
      overflow: "hidden",
      backgroundColor: t.colors.fill,
      border: `1px solid ${t.colors.separator}`,
    },
    canvas: {
      width: "100%",
      height: "100%",
    },
    pending: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: t.space["4"],
      textAlign: "center",
      font: `400 ${t.type.footnote.fontSize}px/${t.type.footnote.lineHeight}px ${t.fontFamily.bodyRegular}, system-ui, sans-serif`,
      color: t.colors.text2,
    },
    hint: {
      position: "absolute",
      bottom: t.space["3"],
      left: "50%",
      transform: "translateX(-50%)",
      maxWidth: "90%",
      padding: `${t.space["2"]}px ${t.space["3"]}px`,
      borderRadius: t.radius.pill,
      backgroundColor: t.chrome.button.fill,
      border: `1px solid ${t.chrome.button.border}`,
      textAlign: "center",
      whiteSpace: "nowrap",
      font: `600 ${t.type.footnote.fontSize}px/${t.type.footnote.lineHeight}px ${t.fontFamily.bodySemiBold}, system-ui, sans-serif`,
      color: t.colors.text,
      pointerEvents: "none",
    },

    overlay: {
      display: "flex",
      flexDirection: "column",
      gap: t.space["3"],
      padding: t.space["4"],
      borderRadius: t.radius.lg,
      backgroundColor: t.colors.fill,
      border: `1px solid ${t.colors.separator}`,
    },
    overlayRow: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: t.space["3"],
    },
    overlayLead: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      gap: t.space["2"],
      minWidth: 0,
    },
    overlayIcon: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
    },
    overlayDot: {
      width: 12,
      height: 12,
      borderRadius: t.radius.pill,
      background: t.colors.action,
      border: `2px solid ${t.colors.onAction}`,
      boxShadow: shadowSchemes[t.scheme].pin,
      display: "inline-block",
    },
    overlayInstruction: {
      font: `600 ${t.type.footnote.fontSize}px/${t.type.footnote.lineHeight}px ${t.fontFamily.bodySemiBold}, system-ui, sans-serif`,
      color: t.colors.text,
    },
    overlayCoord: {
      font: `400 ${t.type.caption.fontSize}px/${t.type.caption.lineHeight}px ${t.fontFamily.bodyRegular}, system-ui, sans-serif`,
      color: t.colors.text3,
    },
    overlayReset: {
      flex: "0 0 auto",
      height: 36,
      padding: `0 ${t.space["4"]}px`,
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.fill,
      border: "none",
      color: t.colors.text,
      font: `600 ${t.type.headline.fontSize}px/${t.type.headline.lineHeight}px ${t.fontFamily.bodySemiBold}, system-ui, sans-serif`,
      cursor: "pointer",
      transition: RESET_TRANSITION_PROPS.map((prop) => `${prop} ${t.motion.dur.d1}ms ${EASE_STANDARD_CSS}`).join(", "),
    },
    overlayResetHovered: {
      backgroundColor: t.colors.fillPressed,
    },
    overlayResetDisabled: {
      color: t.colors.text3,
      cursor: "default",
    },
  }
}
