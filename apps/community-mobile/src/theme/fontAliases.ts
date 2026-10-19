export const appFontAliases = [
  "HankenGrotesk_400Regular",
  "HankenGrotesk_600SemiBold",
  "HankenGrotesk_700Bold",
  "JetBrainsMono_400Regular",
  "Baloo2_800ExtraBold",
] as const

export type AppFontAlias = (typeof appFontAliases)[number]
export type AppFontRegistry<FontSource> = Record<AppFontAlias, FontSource>

export interface AppFontSources<FontSource> {
  body: {
    regular: FontSource
    semiBold: FontSource
    bold: FontSource
  }
  mono: { regular: FontSource }
  brand: { extraBold: FontSource }
}

export function createAppFontRegistry<FontSource>(
  sources: AppFontSources<FontSource>,
): AppFontRegistry<FontSource> {
  return {
    HankenGrotesk_400Regular: sources.body.regular,
    HankenGrotesk_600SemiBold: sources.body.semiBold,
    HankenGrotesk_700Bold: sources.body.bold,
    JetBrainsMono_400Regular: sources.mono.regular,
    Baloo2_800ExtraBold: sources.brand.extraBold,
  }
}
