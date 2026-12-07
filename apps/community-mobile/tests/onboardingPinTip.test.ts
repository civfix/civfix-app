import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

const stagesDir = new URL("../src/components/onboarding/stages/", import.meta.url)

function stageSource(name: string): string {
  return readFileSync(new URL(name, stagesDir), "utf8")
}

// The stages can't render under node, so these read the sources. A pin's tip lands on its spot only when the
// stage lifts it by the art's real height, which the season's topper makes taller.
test("the onboarding takes a pin's height from the shared pin art, topper included", () => {
  const source = stageSource("stageTypes.ts")
  assert.match(source, /import \{ pinArtHeight \} from "@civfix\/ui"/)
  assert.match(source, /return Math\.round\(pinArtHeight\(size\)\)/)
  assert.doesNotMatch(source, /76|64/, "no copy of the art's own aspect")
})

test("each map stage stands its pin's tip on its spot", () => {
  for (const name of ["ReportStage.tsx", "TrackStage.tsx", "TogetherStage.tsx"]) {
    const source = stageSource(name)
    assert.match(source, /const PIN_HEIGHT = pinHeightFor\(PIN_SIZE\)/, name)
    assert.match(source, /spotStyle\(.+, -PIN_SIZE \/ 2, -PIN_HEIGHT[ )]/, name)
  }
})

test("the Track stage lifts its selected pin by the taller topper of its wider art", () => {
  const source = stageSource("TrackStage.tsx")
  assert.match(
    source,
    /const ACTIVE_PIN_LIFT = pinHeadroom\(ACTIVE_PIN_SIZE\) - pinHeadroom\(PIN_SIZE\)/,
  )
  assert.match(
    source,
    /spotStyle\(at, -PIN_SIZE \/ 2, -PIN_HEIGHT - \(active \? ACTIVE_PIN_LIFT : 0\)\)/,
  )
  assert.match(source, /<TeardropPin category=\{category\} size=\{PIN_SIZE\} active=\{active\} \/>/)
})

test("the theme preview lifts its pin by the topper, so its card row keeps main's height", () => {
  const source = stageSource("ThemeStage.tsx")
  assert.match(source, /<View style=\{styles\.pin\}>\s*<TeardropPin /)
  assert.match(source, /pin: \{\s*marginTop: -pinHeadroom\(PIN_SIZE\),?\s*\}/)
})
