/** Host-registered font aliases shared by native and web UI consumers. */
export const fontFamily = {
  // Hanken Grotesk is the one UI family on both platforms, at three weights.
  bodyRegular: "HankenGrotesk_400Regular",
  bodySemiBold: "HankenGrotesk_600SemiBold",
  bodyBold: "HankenGrotesk_700Bold",
  // JetBrains Mono only for codes a person copies or reads back (ticket, service-record reference).
  mono: "JetBrainsMono_400Regular",
  // Baloo 2 is reserved for the per-letter civfix wordmark.
  brand: "Baloo2_800ExtraBold",
} as const
