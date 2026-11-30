import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath, URL } from "node:url"
import { test } from "node:test"
import { tokens } from "@civfix/tokens"
import { defined } from "./helpers/defined.ts"
import { decodeRgbaPng, visiblePixelCount } from "./helpers/png.ts"

const appDir = new URL("../", import.meta.url)
const IMAGESET = new URL("ios/civfix/Images.xcassets/SplashScreenLogo.imageset/", appDir)
const COLORSET = new URL(
  "ios/civfix/Images.xcassets/SplashScreenBackground.colorset/Contents.json",
  appDir,
)
const STORYBOARD = new URL("ios/civfix/SplashScreen.storyboard", appDir)
const INFO_PLIST = new URL("ios/civfix/Info.plist", appDir)
const LIGHT = tokens.color.neutral.paper

function readGenerated(url: URL): string {
  return readFileSync(fileURLToPath(url), "utf8")
}

interface ColorsetContents {
  colors: {
    appearances?: { appearance: string; value: string }[]
    color: { components: Record<string, string> }
  }[]
}

function assertComponents(components: Record<string, string>, hex: string, label: string) {
  const channels: [string, number][] = ["red", "green", "blue"].map((channel, at) => [
    channel,
    parseInt(hex.replace("#", "").slice(at * 2, at * 2 + 2), 16) / 255,
  ])
  for (const [channel, expected] of channels) {
    assert.ok(
      Math.abs(Number(components[channel]) - expected) < 1e-6,
      `${label}: ${channel} is ${String(components[channel])}, expected ${expected} (${hex})`,
    )
  }
  assert.equal(Number(components.alpha), 1, `${label}: alpha must be opaque`)
}

const skipWithoutPrebuild = existsSync(fileURLToPath(STORYBOARD)) ? false : "no local ios/ prebuild"

test(
  "the generated ios launch image is blank, not a logo left by an older prebuild",
  { skip: skipWithoutPrebuild },
  () => {
    for (const name of ["image.png", "image@2x.png", "image@3x.png"]) {
      const png = decodeRgbaPng(readFileSync(fileURLToPath(new URL(name, IMAGESET))))
      assert.equal(
        visiblePixelCount(png),
        0,
        `SplashScreenLogo.imageset/${name} draws something: this ios/ predates the blank launch screen, re-run the prebuild`,
      )
    }
  },
)

test(
  "the generated storyboard binds its background to the named colour asset",
  { skip: skipWithoutPrebuild },
  () => {
    assert.match(
      readGenerated(STORYBOARD),
      /<color key="backgroundColor" name="SplashScreenBackground"\/>/,
      "the container view must reference the colorset by name, or the appearance never switches",
    )
  },
)

test(
  "the generated ios background colorset carries the light paper and nothing else",
  { skip: skipWithoutPrebuild },
  () => {
    const { colors } = JSON.parse(readGenerated(COLORSET)) as ColorsetContents
    assert.equal(
      colors.length,
      1,
      "SplashScreenBackground must hold a single appearance; a second one reopens dark mode",
    )
    assert.equal(
      colors.filter((entry) =>
        (entry.appearances ?? []).some(
          (appearance) => appearance.appearance === "luminosity" && appearance.value === "dark",
        ),
      ).length,
      0,
    )
    assertComponents(
      defined(colors[0], "the light appearance").color.components,
      LIGHT,
      "SplashScreenBackground light",
    )
  },
)

test(
  "the generated Info.plist leaves the app itself on the device appearance",
  { skip: skipWithoutPrebuild },
  () => {
    const plist = readGenerated(INFO_PLIST)
    assert.match(plist, /<key>UIUserInterfaceStyle<\/key>\s*<string>Automatic<\/string>/)
    assert.match(plist, /<key>UILaunchStoryboardName<\/key>\s*<string>SplashScreen<\/string>/)
  },
)
