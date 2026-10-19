// The profile schema caps displayName at 80 characters, and a longer name fails the save with copy the
// person cannot act on. The cap and the submit rule live in @civfix/ui's shared first-run form (the model is
// behaviourally tested there); FirstRunGate imports react-native, which node --test cannot load, so this
// guard pins that the shared form uses that cap and rule and that the gate renders the shared form.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { URL } from "node:url"

const gate = readFileSync(new URL("./FirstRunGate.tsx", import.meta.url), "utf8")
const form = readFileSync(new URL("../../../../packages/ui/src/auth/FirstRunForm.tsx", import.meta.url), "utf8")

test("the name field takes its cap from the contract's display name limit", () => {
  assert.match(form, /maxLength=\{DISPLAY_NAME_MAX_LENGTH\}/)
  assert.doesNotMatch(form, /const (DISPLAY|FIRST|LAST)_NAME_MAX = /)
})

test("Finish setup is gated by the shared model's submit rule", () => {
  assert.match(form, /if \(!canSubmit\) return/)
  assert.match(form, /disabled=\{!form\.view\.canSubmit\}/)
  assert.match(gate, /const form = useFirstRunForm\(user\)/)
  assert.match(gate, /<FirstRunFields form=\{form\} \/>/)
})
