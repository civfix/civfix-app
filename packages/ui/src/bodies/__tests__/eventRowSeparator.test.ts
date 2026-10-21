import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const code = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
const row = code(readFileSync(new URL("../EventRow.tsx", import.meta.url), "utf8"))

function styleBlock(name: string): string {
  const m = new RegExp(`\\n  ${name}: \\{([\\s\\S]*?)\\n  \\},`).exec(row)
  if (!m || m[1] === undefined) throw new Error(`style "${name}" not found`)
  return m[1]
}

describe("the event row's separator dots can never orphan", () => {
  it("keeps the info line to one line, so its in-flow dots always sit between two segments", () => {
    expect(row).toMatch(/<Text variant="footnote" numeric color=\{th\.colors\.text2\} numberOfLines=\{1\}>\s*\{lead \?/)
    expect(row).toContain('{lead && time ? " · " : null}')
    expect(row).toContain("{going ? ` · ${going}` : null}")
  })

  it("carries the distance's dot inside the distance text, tied by a no-break space, and only after a place", () => {
    expect(row).toContain("{place ? `\\u00a0· ${distance}` : distance}")
    expect(styleBlock("placeLine")).not.toMatch(/flexWrap/)
    expect(styleBlock("distance")).toContain("flexShrink: 0")
    expect(styleBlock("place")).toContain("flexShrink: 1")
  })
})
