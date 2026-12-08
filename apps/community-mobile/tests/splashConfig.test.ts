import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { fileURLToPath, URL } from "node:url"
import { test } from "node:test"
import { tokens } from "@civfix/tokens"
import { appConfigFactory, pluginOptions } from "./helpers/appConfig.ts"
import { decodeRgbaPng, visiblePixelCount } from "./helpers/png.ts"

const appConfig = appConfigFactory({ config: {} })
const appDir = new URL("../", import.meta.url)

const LIGHT = tokens.color.neutral.paper

function splashPlugin(): Record<string, unknown> {
  return pluginOptions(
    appConfig,
    "expo-splash-screen",
    "app.config.js declares no expo-splash-screen plugin tuple",
  )
}

test("the app itself still follows the device appearance", () => {
  assert.equal(
    appConfig.userInterfaceStyle,
    "automatic",
    "the launch screen is light-only, but the app proper must keep following the device",
  )
})

test("the splash background is the light paper token and nothing else", () => {
  assert.equal(appConfig.splash.backgroundColor, LIGHT)
  assert.equal(
    appConfig.splash.dark,
    undefined,
    "a dark splash block puts the launch screen back on two appearances",
  )
})

test("the expo-splash-screen plugin bakes one appearance, the light one", () => {
  const plugin = splashPlugin()
  assert.equal(plugin.backgroundColor, LIGHT)
  assert.equal(
    plugin.dark,
    undefined,
    "the plugin's dark block is what the prebuild bakes; it must be gone",
  )
})

test("the android splash and adaptive icon sit on the same single light field", () => {
  assert.equal(appConfig.android.adaptiveIcon.backgroundColor, LIGHT)
  assert.equal(appConfig.android.adaptiveIcon.dark, undefined)
  assert.equal(appConfig.android.splash, undefined)
})

test("the native launch screen shows the paper and nothing over it", () => {
  const image = splashPlugin().image
  assert.ok(
    typeof image === "string",
    "the plugin needs an image, or its iOS storyboard loses the paper",
  )
  const png = decodeRgbaPng(readFileSync(fileURLToPath(new URL(image, appDir))))
  assert.equal(
    visiblePixelCount(png),
    0,
    `${image} draws something; LoadingSplash animates the wordmark in from an empty screen, so a native logo flashes before it`,
  )
  const plugin = splashPlugin()
  for (const platform of ["ios", "android"] as const) {
    const override = plugin[platform]
    assert.equal(
      override,
      undefined,
      `the plugin's ${platform} block would override the blank image; keep the launch screen in the root options`,
    )
  }
  for (const key of ["tabletImage", "drawable", "mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"]) {
    assert.equal(plugin[key], undefined, `the plugin's ${key} would draw over the blank image`)
  }
  assert.equal(
    appConfig.splash.image,
    undefined,
    "the top-level splash block must not name a logo either",
  )
})
