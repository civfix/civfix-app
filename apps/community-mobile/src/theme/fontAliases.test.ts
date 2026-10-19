import assert from "node:assert/strict"
import { test } from "node:test"
import { createAppFontRegistry } from "./fontAliases.ts"

test("the useFonts registry loads one UI family at three weights, the code mono and the wordmark face", () => {
  const sources = {
    body: { regular: 1, semiBold: 2, bold: 3 },
    mono: { regular: 4 },
    brand: { extraBold: 5 },
  }
  const registry = createAppFontRegistry(sources)

  assert.deepEqual(registry, {
    HankenGrotesk_400Regular: 1,
    HankenGrotesk_600SemiBold: 2,
    HankenGrotesk_700Bold: 3,
    JetBrainsMono_400Regular: 4,
    Baloo2_800ExtraBold: 5,
  })
})
