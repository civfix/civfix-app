import { describe, expect, it } from "vitest"
import { fontFamily } from "../fontFamily"

describe("theme font aliases", () => {
  it("loads one UI family at the three weights the type scale uses", () => {
    expect(new Set([fontFamily.bodyRegular, fontFamily.bodySemiBold, fontFamily.bodyBold])).toEqual(
      new Set(["HankenGrotesk_400Regular", "HankenGrotesk_600SemiBold", "HankenGrotesk_700Bold"]),
    )
  })

  it("has no second display family and no medium or extra-bold weight", () => {
    for (const alias of Object.values(fontFamily)) {
      expect(alias).not.toMatch(/Bricolage|Manrope|_500Medium|HankenGrotesk_800/)
    }
  })

  it("keeps mono for copyable codes and Baloo as the brand-only face", () => {
    expect(fontFamily.mono).toBe("JetBrainsMono_400Regular")
    expect(fontFamily.brand).toBe("Baloo2_800ExtraBold")
    expect(Object.values(fontFamily).filter((alias) => alias.startsWith("Baloo2_"))).toEqual([
      fontFamily.brand,
    ])
  })
})
