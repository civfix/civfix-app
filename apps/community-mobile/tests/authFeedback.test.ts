import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { URL } from "node:url"

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8")
const otp = read("../app/auth/otp.tsx")
const authOptions = read("../src/components/AuthOptions.tsx")
const firstRun = read("../src/components/FirstRunGate.tsx")
const steps = read("../../../packages/ui/src/auth/SignInSteps.tsx")
const codeStep = read("../../../packages/ui/src/auth/CodeEntryStep.tsx")
const form = read("../../../packages/ui/src/auth/FirstRunForm.tsx")
const errorLine = read("../../../packages/ui/src/auth/ErrorLine.tsx")

test("a sign-in or first-run error is said once: announced on native, an alert on the web", () => {
  assert.match(errorLine, /if \(Platform\.OS !== "web"\) announce\(message\)/)
  assert.match(errorLine, /accessibilityRole=\{Platform\.OS === "web" \? "alert" : undefined\}/)
  assert.equal(steps.match(/<ErrorLine message=/g)?.length, 2)
  assert.equal(codeStep.match(/<ErrorLine message=/g)?.length, 1)
  assert.match(form, /<ErrorLine message=\{form\.error\} \/>/)
  for (const [name, source] of [
    ["otp", otp],
    ["AuthOptions", authOptions],
    ["FirstRunGate", firstRun],
  ] as const) {
    assert.doesNotMatch(source, /announce\(/, `${name}: the shared ErrorLine already announces`)
    assert.doesNotMatch(source, /accessibilityLiveRegion/, `${name}: a live region would double-announce on Android`)
  }
})

test("the OTP screen never interpolates the server's raw message into its localized copy", () => {
  assert.doesNotMatch(otp, /errorMessage\(/)
  assert.match(otp, /setError\(failure === "other" \? friendlyError\(t, err\) : t\("code\.wrong"\)\)/)
})

test("the first-run form's spinner follows the save mutation, so it clears when the save settles", () => {
  assert.match(form, /submitting: update\.isPending,/)
})

test("a failed handle check says so and offers a full-size retry instead of leaving Finish setup dead", () => {
  assert.match(form, /const \{ availability, checkedHandle \} = useHandleAvailabilityCheck\(handle, null\)/)
  assert.match(form, /const retryHandleCheck = useCallback\(\(\) => void refetch\(\), \[refetch\]\)/)
  const hint = form.slice(form.indexOf("function HandleHint("))
  assert.match(hint, /content: t\("handle\.check_failed"\)/)
  assert.match(hint, /<Button label=\{t\("handle\.retry"\)\} variant="tertiary" size="compact" onPress=\{onRetry\} \/>/)
  assert.match(hint, /accessibilityLiveRegion="polite"/)
})
