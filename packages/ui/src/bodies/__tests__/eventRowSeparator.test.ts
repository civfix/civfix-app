import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const code = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
const row = code(readFileSync(new URL("../EventRow.tsx", import.meta.url), "utf8"))

function styleBlock(name: string): string {
  const m = new RegExp(`\\n  ${name}: \\{([\\s\\S]*?)\\n  \\},`).exec(row)
  if (!m || m[1] === undefined) throw new Error(`style "${name}" not found`)
  return m[1]
}

describe("the event card's separator dots can never orphan", () => {
  it("keeps the info line to one line, so its in-flow dots always sit between two segments", () => {
    expect(row).toMatch(/<Text variant="footnote" numeric color=\{th\.colors\.text2\} numberOfLines=\{1\}>\s*\{lead \?/)
    expect(row).toContain('{lead && info ? " · " : null}')
    expect(row).toContain('const info = [time, place].filter(Boolean).join(" · ")')
  })

  it("joins the foot line's count and distance only between present parts, on one line", () => {
    expect(row).toContain('{[fact, distance].filter(Boolean).join(" · ")}')
    expect(styleBlock("footText")).toContain("flexShrink: 1")
  })
})
