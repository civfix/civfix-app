import React from "react"
import Svg, { Path } from "react-native-svg"

// Google's sign-in branding requires the four-colour mark on a neutral button, so these hexes are the
// vendor's, not the theme's, and must not follow the colour scheme.
const GOOGLE_BLUE = "#4285F4"
const GOOGLE_GREEN = "#34A853"
const GOOGLE_YELLOW = "#FBBC05"
const GOOGLE_RED = "#EA4335"

interface MarkProps {
  size?: number
  color?: string
}

/** Shaped like a lucide icon so `Button` can lead with it. */
export function GoogleMark({ size = 20 }: MarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        fill={GOOGLE_BLUE}
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <Path
        fill={GOOGLE_GREEN}
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"
      />
      <Path
        fill={GOOGLE_YELLOW}
        d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.05l3.01-2.33z"
      />
      <Path
        fill={GOOGLE_RED}
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59C13.47.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </Svg>
  )
}

export function AppleMark({ size = 20, color }: MarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 384 512" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        fill={color}
        d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zM255.1 90.3c30.7-36.4 27.9-69.6 27-81.5-27.1 1.6-58.5 18.5-76.4 39.3-19.7 22.2-31.3 49.7-28.8 80.3 29.3 2.3 56.1-12.8 78.2-38.1z"
      />
    </Svg>
  )
}
