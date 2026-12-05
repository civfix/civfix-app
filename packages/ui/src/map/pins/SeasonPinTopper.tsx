import type { ColorSchemeName } from "../../theme"

/** Viewbox units the season's topper rises above the pin body; 0 keeps today's pin box exactly. */
export const PIN_TOPPER_HEADROOM = 0

/** Pixels the topper adds above a pin rendered `size` wide, so badges and counts stay on the body's corner. */
export function pinHeadroom(size: number): number {
  return (PIN_TOPPER_HEADROOM * size) / 64
}

/** The season's decoration drawn on top of a pin body, inside the pin's own Svg. */
export function SeasonPinTopper(_props: { scheme: ColorSchemeName; outline: string | null }) {
  return null
}

/** The season's decoration on top of a cluster bubble `size` wide. */
export function SeasonClusterTopper(_props: { size: number; scheme: ColorSchemeName }) {
  return null
}
