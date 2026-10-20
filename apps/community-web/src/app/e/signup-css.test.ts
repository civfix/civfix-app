import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const css = readFileSync(new URL("./signup.css", import.meta.url), "utf8")

function rule(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`)
  if (start === -1) return ""
  return source.slice(start, source.indexOf("}", start))
}

describe("signup page column", () => {
  it("keeps the wordmark and the content on one 672 column with the 16 gutter every outside page uses", () => {
    const column = rule(css, ".signup-top,\n.signup-shell")
    expect(column).toContain("max-width: 672px")
    expect(column).toContain("padding: 0 var(--space-4)")
  })

  it("keeps the cover inside the column, so nothing can push the page sideways on a narrow phone", () => {
    const cover = rule(css, ".signup-cover")
    expect(cover).toContain("width: 100%")
    expect(cover).not.toMatch(/margin[^;]*calc\(/)
  })

  it("draws every color from a role token, so the page follows the color scheme", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(css).not.toMatch(/--signup-accent|--fg-|--bg-1|--bg-card|--bloom/)
  })
})
