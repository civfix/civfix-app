import { useFonts } from "expo-font"
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
} from "@expo-google-fonts/hanken-grotesk"
import { JetBrainsMono_400Regular } from "@expo-google-fonts/jetbrains-mono"
import { Baloo2_800ExtraBold } from "@expo-google-fonts/baloo-2"
import { createAppFontRegistry } from "./fontAliases"

const appFontRegistry = createAppFontRegistry({
  body: {
    regular: HankenGrotesk_400Regular,
    semiBold: HankenGrotesk_600SemiBold,
    bold: HankenGrotesk_700Bold,
  },
  mono: { regular: JetBrainsMono_400Regular },
  brand: { extraBold: Baloo2_800ExtraBold },
})

export function useAppFonts(): { loaded: boolean; error: Error | null } {
  const [loaded, error] = useFonts(appFontRegistry)
  return { loaded, error: error ?? null }
}
