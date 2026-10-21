import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const code = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
const form = code(readFileSync(new URL("../FirstRunForm.tsx", import.meta.url), "utf8"))

describe("the first-run handle hint", () => {
  it("announces availability changes politely, from the one hint both hosts render", () => {
    const hint = form.slice(form.indexOf("function HandleHint"))
    expect(hint).toMatch(/<View style=\{styles\.hint\} accessibilityLiveRegion="polite">/)
    expect(hint).toContain('t("handle.checking")')
    expect(hint).toContain('t("handle.available", { handle })')
    expect(hint).toContain('t("handle.taken", { handle })')
    expect(form).toContain("<HandleHint view={view}")
  })
})
