import { View } from "react-native"
import Svg, { Path, G } from "react-native-svg"
import { useTheme, pointerEventStyles } from "../../theme"
import { Icon, iconMap } from "../../typography"
import { inkOnFill, pinOutlineFor } from "./appearance"
import { PIN_TOPPER_HEADROOM, SeasonPinTopper } from "./SeasonPinTopper"

const BODY_OUTLINE_WIDTH = 2.5

const BODY_PATH =
  "M32 4 C46 4 58 16 58 30 C58 46 40 60 34 68 C33 69 31 69 30 68 C24 60 6 46 6 30 C6 16 18 4 32 4 Z"

/** Rendered height of a pin `size` wide, the season's topper included: its tip sits this far below the box's top. */
export function pinArtHeight(size: number): number {
  return size * ((76 + PIN_TOPPER_HEADROOM) / 64)
}

export function PinSvg({ fill, glyph, size }: { fill: string; glyph: string; size: number }) {
  const t = useTheme()
  const outline = pinOutlineFor(t.scheme)
  return (
    <Svg
      width={size}
      height={pinArtHeight(size)}
      viewBox={`0 ${-PIN_TOPPER_HEADROOM} 64 ${76 + PIN_TOPPER_HEADROOM}`}
      fill="none"
    >
      <Path
        d={BODY_PATH}
        fill={fill}
        {...(outline !== null ? { stroke: outline } : {})}
        {...(outline ? { strokeWidth: BODY_OUTLINE_WIDTH } : {})}
        strokeLinejoin="round"
      />
      <G
        transform="translate(20 16)"
        stroke={inkOnFill(fill, t.scheme, t.colors.onAccent)}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <Path d={glyph} />
      </G>
      <SeasonPinTopper scheme={t.scheme} outline={outline} />
    </Svg>
  )
}

export type PinBadge = "plus" | "check" | null

const BADGE_SIZE = 17

export function PinBadge({ badge, inset = 0 }: { badge: PinBadge; inset?: number }) {
  const t = useTheme()
  if (!badge) return null
  const fill = badge === "check" ? t.colors.brand.moss : t.colors.brand.bloom
  return (
    <View
      style={[
        {
          position: "absolute",
          top: inset - 2,
          right: -2,
          width: BADGE_SIZE,
          height: BADGE_SIZE,
          borderRadius: BADGE_SIZE / 2,
          backgroundColor: fill,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1.5,
          borderColor: t.colors.onAccent,
        },
        pointerEventStyles.none,
      ]}
    >
      <Icon
        icon={badge === "check" ? iconMap.Check : iconMap.Plus}
        size={11}
        color={t.colors.onAccent}
        strokeWidth={2.5}
      />
    </View>
  )
}
