import { View } from "react-native"
import Svg, { Circle, G, Line, Rect } from "react-native-svg"
import { pointerEventStyles, type ColorSchemeName } from "../../theme"
import { ACTIVE_SEASON, seasonLook } from "../../theme/season"

const ORNAMENT = seasonLook(ACTIVE_SEASON)?.ornament ?? null

/** Viewbox units the season's topper rises above the pin body; 0 keeps today's pin box exactly. */
export const PIN_TOPPER_HEADROOM = ORNAMENT ? 11 : 0

/** Pixels the topper adds above a pin rendered `size` wide, so badges and counts stay on the body's corner. */
export function pinHeadroom(size: number): number {
  return (PIN_TOPPER_HEADROOM * size) / 64
}

/**
 * An ornament's cap and hanger on the pin's crown, so every pin hangs like a bauble. The cap covers the
 * apex only, above the glyph and clear of the badge corner, so the category fill is still the pin. The
 * edge takes the pin outline when the scheme has one, keeping the family's single silhouette.
 */
export function SeasonPinTopper({
  scheme,
  outline,
}: {
  scheme: ColorSchemeName
  outline: string | null
}) {
  const ornament = ORNAMENT?.[scheme]
  if (!ornament) return null
  const edge = outline ?? ornament.edge
  return (
    <G>
      <Circle cx={32} cy={-5.5} r={3.6} stroke={edge} strokeWidth={4.4} fill="none" />
      <Circle cx={32} cy={-5.5} r={3.6} stroke={ornament.cap} strokeWidth={2.2} fill="none" />
      <Rect
        x={25}
        y={-1.5}
        width={14}
        height={8}
        rx={2}
        fill={ornament.cap}
        stroke={edge}
        strokeWidth={1.8}
      />
      <G stroke={ornament.ridge} strokeWidth={1.4} strokeLinecap="round">
        <Line x1={29.5} y1={0.5} x2={29.5} y2={4.5} />
        <Line x1={34.5} y1={0.5} x2={34.5} y2={4.5} />
      </G>
    </G>
  )
}

/** The same cap on a cluster bubble `size` wide: the round bubble becomes the bauble it already looks like. */
export function SeasonClusterTopper({ size, scheme }: { size: number; scheme: ColorSchemeName }) {
  const ornament = ORNAMENT?.[scheme]
  if (!ornament) return null
  const width = size * 0.42
  return (
    <View
      style={[
        // The bubble's 2 px border sits outside this box, hence the -2s.
        { position: "absolute", left: (size - width) / 2 - 2, top: -width * 0.62 - 2 },
        pointerEventStyles.none,
      ]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={width * 0.8} viewBox="0 0 20 16">
        <Circle cx={10} cy={4} r={2.8} stroke={ornament.edge} strokeWidth={3.4} fill="none" />
        <Circle cx={10} cy={4} r={2.8} stroke={ornament.cap} strokeWidth={1.7} fill="none" />
        <Rect
          x={3.5}
          y={6.5}
          width={13}
          height={7.5}
          rx={1.8}
          fill={ornament.cap}
          stroke={ornament.edge}
          strokeWidth={1.3}
        />
        <G stroke={ornament.ridge} strokeWidth={1.1} strokeLinecap="round">
          <Line x1={7.8} y1={8.3} x2={7.8} y2={12.2} />
          <Line x1={12.2} y1={8.3} x2={12.2} y2={12.2} />
        </G>
      </Svg>
    </View>
  )
}
