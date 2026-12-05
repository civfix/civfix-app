import { Circle, G, Path, Rect } from "react-native-svg"
import type { ColorSchemeName } from "../../theme"
import { ACTIVE_SEASON, seasonLook } from "../../theme/season"

const HAT = seasonLook(ACTIVE_SEASON)?.hat ?? null

/** Viewbox units the season's topper rises above the pin body; 0 keeps today's pin box exactly. */
export const PIN_TOPPER_HEADROOM = HAT ? 14 : 0

/** Pixels the topper adds above a pin rendered `size` wide, so badges and counts stay on the body's corner. */
export function pinHeadroom(size: number): number {
  return (PIN_TOPPER_HEADROOM * size) / 64
}

/**
 * The wordmark's hat, shrunk onto the pin's crown. The brim stops above the glyph and the tip flops left,
 * away from the badge corner, so the category fill and glyph still carry the pin. The felt takes the pin
 * outline when the scheme has one, so a red hat still parts from a red pin.
 */
export function SeasonPinTopper({
  scheme,
  outline,
}: {
  scheme: ColorSchemeName
  outline: string | null
}) {
  const hat = HAT?.[scheme]
  if (!hat) return null
  return (
    <G transform="rotate(-10 30 9) translate(13.5 -13.4) scale(0.7)">
      <Path
        d="M39 31 C39 18 34 6 25 5 C17 4 11 8 7.5 14.5 C11 12.5 15 13.5 17 16.5 C13.5 20 11.5 25 11 31 Z"
        fill={hat.felt}
        stroke={outline ?? hat.edge}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Rect x={5} y={27} width={37} height={10} rx={5} fill={hat.trim} stroke={hat.edge} strokeWidth={2} />
      <Circle cx={7.5} cy={16} r={4.8} fill={hat.trim} stroke={hat.edge} strokeWidth={2} />
    </G>
  )
}

/** Clusters stay bare: their count is the only thing they say. */
export function SeasonClusterTopper(_props: { size: number; scheme: ColorSchemeName }) {
  return null
}
