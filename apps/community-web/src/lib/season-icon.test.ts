import { existsSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { appleTouchIconPathFor, iconPathFor } from "./season-icon"

describe("the browser-tab icon follows the season", () => {
  it("T10: picks the everyday or the christmas favicon, and the christmas one ships", () => {
    expect(iconPathFor("none")).toBe("/favicon.svg")
    expect(iconPathFor("christmas")).toBe("/favicon-christmas.svg")
    expect(existsSync(new URL("../../public/favicon-christmas.svg", import.meta.url))).toBe(true)
  })
})

describe("the install icon follows the season", () => {
  it("T5: picks the everyday or the ornament-pin tab and touch icons, and both christmas ones ship", () => {
    expect(iconPathFor("christmas")).toBe("/favicon-christmas.svg")
    expect(iconPathFor("none")).toBe("/favicon.svg")
    expect(appleTouchIconPathFor("christmas")).toBe("/apple-touch-icon-christmas.png")
    expect(appleTouchIconPathFor("none")).toBe("/apple-touch-icon.png")
    expect(
      existsSync(new URL("../../public/apple-touch-icon-christmas.png", import.meta.url)),
    ).toBe(true)
  })
})
