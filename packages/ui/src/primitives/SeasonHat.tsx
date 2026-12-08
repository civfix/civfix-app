import { StyleSheet, View } from "react-native"
import Svg, { Circle, Path, Rect } from "react-native-svg"
import { pointerEventStyles, type ColorSchemeName } from "../theme"
import { ACTIVE_SEASON, seasonLook } from "../theme/season"

/**
 * The season's hat, worn on the "c" of a wordmark whose letters are `size` tall: the brim sits across the
 * letter's top so the hat reads as attached at every size, and the tip flops left, clear of the "i" dot. Rendered inside the
 * wordmark's row, which places it; nothing when the active season has no hat. Decorative, so it never takes
 * a tap and screen readers skip it: the wordmark keeps its own "civfix" label.
 */
export function SeasonHat({ size, scheme }: { size: number; scheme: ColorSchemeName }) {
  const hat = seasonLook(ACTIVE_SEASON)?.hat?.[scheme]
  if (!hat) return null
  const width = size * 0.66
  // Offsets are fractions of the font size, measured on Baloo 2 in a row whose line box is the font's own.
  return (
    <View
      style={[styles.hat, { left: -size * 0.1, top: size * 0.18 }, pointerEventStyles.none]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={width * (40 / 48)} viewBox="0 0 48 40">
        <Path
          d="M39 31 C39 18 34 6 25 5 C17 4 11 8 7.5 14.5 C11 12.5 15 13.5 17 16.5 C13.5 20 11.5 25 11 31 Z"
          fill={hat.felt}
        />
        <Rect
          x={5}
          y={27}
          width={37}
          height={10}
          rx={5}
          fill={hat.trim}
          stroke={hat.edge}
          strokeWidth={1.3}
        />
        <Circle cx={7.5} cy={16} r={4.8} fill={hat.trim} stroke={hat.edge} strokeWidth={1.3} />
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  hat: {
    position: "absolute",
    transform: [{ rotate: "-10deg" }],
    transformOrigin: "50% 100%",
  },
})
