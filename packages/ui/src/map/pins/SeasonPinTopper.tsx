import { View } from "react-native"
import Svg, { Path } from "react-native-svg"
import { pointerEventStyles, type ColorSchemeName } from "../../theme"
import { ACTIVE_SEASON, seasonLook } from "../../theme/season"

const SNOW = seasonLook(ACTIVE_SEASON)?.snow ?? null

/** Viewbox units the season's topper rises above the pin body; 0 keeps today's pin box exactly. */
export const PIN_TOPPER_HEADROOM = SNOW ? 3 : 0

/** Pixels the topper adds above a pin rendered `size` wide, so badges and counts stay on the body's corner. */
export function pinHeadroom(size: number): number {
  return (PIN_TOPPER_HEADROOM * size) / 64
}

// A drift heaped slightly above the crown with drips that stop short of the glyph (which starts at y 20) by a few units.
const PIN_SNOW =
  "M12 11.5 C12.5 5 21 1 32 1 C43 1 51.5 5 52 11.5 C50.5 13.5 48 13.5 46.5 12 C45.5 15.5 41.5 16 40.5 12.5 C38.5 14 35.5 14 34.5 12.5 C33.5 16.5 29 16.5 28.5 12.5 C26.5 14 23.5 14 22.5 12.5 C21 15 17.5 15 16.5 12 C15 13.5 12.5 13.5 12 11.5 Z"

/**
 * Snow on the pin's crown: the top fifth only, so the category fill and glyph still carry the pin. The edge
 * takes the pin outline when the scheme has one, keeping the family's single silhouette.
 */
export function SeasonPinTopper({
  scheme,
  outline,
}: {
  scheme: ColorSchemeName
  outline: string | null
}) {
  const snow = SNOW?.[scheme]
  if (!snow) return null
  return (
    <Path
      d={PIN_SNOW}
      fill={snow.snow}
      stroke={outline ?? snow.edge}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  )
}

/** The same drift on a cluster bubble `size` wide. */
export function SeasonClusterTopper({ size, scheme }: { size: number; scheme: ColorSchemeName }) {
  const snow = SNOW?.[scheme]
  if (!snow) return null
  const width = size * 0.78
  return (
    <View
      style={[
        // The bubble's 2 px border sits outside this box, hence the -2s.
        { position: "absolute", left: (size - width) / 2 - 2, top: -size * 0.06 - 2 },
        pointerEventStyles.none,
      ]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={width * (12 / 32)} viewBox="0 0 32 12">
        <Path
          d="M1.5 9 C3 3.5 9 0.8 16 0.8 C23 0.8 29 3.5 30.5 9 C29.5 10.5 27.5 10.5 26.5 9.5 C25.5 11.5 22.5 11.5 21.5 9.8 C19.5 10.8 17.5 10.8 16.5 9.8 C15 11.6 12 11.6 11 9.8 C9.5 10.8 7.5 10.8 6.5 9.5 C5 10.8 2.5 10.6 1.5 9 Z"
          fill={snow.snow}
          stroke={snow.edge}
          strokeWidth={1}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  )
}
