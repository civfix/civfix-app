import assert from "node:assert/strict"
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { after, test } from "node:test"
import { fileURLToPath } from "node:url"
import { ACTIVE_SEASON, type SeasonName } from "../../../packages/ui/src/theme/season.ts"

interface IconConfig {
  icon: string
  android: { adaptiveIcon: { foregroundImage: string } }
}

const require = createRequire(import.meta.url)
const appDir = fileURLToPath(new URL("..", import.meta.url).href)
const repoRoot = join(appDir, "..", "..")
const SEASON_FILE = join("packages", "ui", "src", "theme", "season.ts")
const SWITCH_LINE = /^export const ACTIVE_SEASON: SeasonName = "[a-z]+"$/m

const ICONS: Readonly<Record<SeasonName, { icon: string; adaptive: string }>> = {
  none: { icon: "./assets/icon.png", adaptive: "./assets/adaptive-icon.png" },
  christmas: {
    icon: "./assets/season/christmas-icon.png",
    adaptive: "./assets/season/christmas-adaptive-icon.png",
  },
}

const trees: string[] = []
after(() => {
  for (const tree of trees) rmSync(tree, { recursive: true, force: true })
})

/** The repo's own app.config.js in a scratch monorepo whose season.ts differs from the real one in its switch only. */
function configPathForSeason(season: SeasonName): string {
  const tree = mkdtempSync(join(tmpdir(), "civfix-season-icon-"))
  trees.push(tree)
  symlinkSync(join(repoRoot, "node_modules"), join(tree, "node_modules"), "dir")
  const seasonSource = readFileSync(join(repoRoot, SEASON_FILE), "utf8")
  assert.match(seasonSource, SWITCH_LINE, "season.ts no longer has the switch line this test flips")
  mkdirSync(dirname(join(tree, SEASON_FILE)), { recursive: true })
  writeFileSync(
    join(tree, SEASON_FILE),
    seasonSource.replace(SWITCH_LINE, `export const ACTIVE_SEASON: SeasonName = "${season}"`),
  )
  const configPath = join(tree, "apps", "community-mobile", "app.config.js")
  mkdirSync(dirname(configPath), { recursive: true })
  copyFileSync(join(appDir, "app.config.js"), configPath)
  return configPath
}

function loadConfig(configPath: string, variant: string | undefined): IconConfig {
  const previous = process.env.CIVFIX_APP_VARIANT
  if (variant === undefined) delete process.env.CIVFIX_APP_VARIANT
  else process.env.CIVFIX_APP_VARIANT = variant
  try {
    Reflect.deleteProperty(require.cache, configPath)
    const factory = require(configPath) as (context: {
      config: Record<string, unknown>
    }) => IconConfig
    return factory({ config: {} })
  } finally {
    if (previous === undefined) delete process.env.CIVFIX_APP_VARIANT
    else process.env.CIVFIX_APP_VARIANT = previous
    Reflect.deleteProperty(require.cache, configPath)
  }
}

test("T1: the store app wears the christmas icons when the season is christmas", () => {
  const config = loadConfig(configPathForSeason("christmas"), undefined)
  assert.equal(config.icon, "./assets/season/christmas-icon.png")
  assert.equal(
    config.android.adaptiveIcon.foregroundImage,
    "./assets/season/christmas-adaptive-icon.png",
  )
})

test("T2: the store app wears today's icons when the season is none", () => {
  const config = loadConfig(configPathForSeason("none"), undefined)
  assert.equal(config.icon, "./assets/icon.png")
  assert.equal(config.android.adaptiveIcon.foregroundImage, "./assets/adaptive-icon.png")
})

test("T3: the development variant keeps its own icon while its adaptive icon follows the season", () => {
  const config = loadConfig(configPathForSeason("christmas"), "development")
  assert.equal(config.icon, "./assets/icon-dev.png")
  assert.equal(
    config.android.adaptiveIcon.foregroundImage,
    "./assets/season/christmas-adaptive-icon.png",
  )
})

test("T4: the config uses the season season.ts switches on", () => {
  const config = loadConfig(join(appDir, "app.config.js"), undefined)
  assert.equal(config.icon, ICONS[ACTIVE_SEASON].icon)
  assert.equal(config.android.adaptiveIcon.foregroundImage, ICONS[ACTIVE_SEASON].adaptive)
})
