import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { surfaceSource } from "../../__tests__/sourceGuards"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const HEADER = strip(read("../profile/ProfileHeader.tsx"))
const VIEW = strip(read("../ProfileView.tsx"))
const OWN = strip(read("../ProfileBody.tsx"))
const PERSON = strip(surfaceSource("personDetail"))

const styleBlock = (name: string): string => {
  const found = new RegExp(`\\n  ${name}: \\{([\\s\\S]*?)\\n  \\},`).exec(HEADER)
  if (!found || found[1] === undefined) throw new Error(`style "${name}" not found`)
  return found[1]
}

describe("the facts line marks only the facts that lead somewhere", () => {
  it("underlines a fact's label only when it has a press target", () => {
    expect(HEADER).toContain("style={onPress ? styles.factLinkLabel : null}")
    expect(styleBlock("factLinkLabel")).toContain('textDecorationLine: "underline"')
    expect(styleBlock("fact")).not.toContain("textDecorationLine")
  })

  it("draws a fact with nothing to open as a plain View, never a dead link", () => {
    expect(HEADER).toContain("if (!onPress) return <View style={styles.fact}>{content}</View>")
  })

  it("hands followers and following to the connections push, and never makes the fixed count pressable", () => {
    expect(HEADER).toContain('onPress={onOpenConnections ? () => onOpenConnections("followers") : undefined}')
    expect(HEADER).toContain('onPress={onOpenConnections ? () => onOpenConnections("following") : undefined}')
    const fixed = /<FactLink count=\{String\(fixed\)\}[^>]*\/>/.exec(HEADER)?.[0] ?? ""
    expect(fixed, "the fixed fact must still be findable").not.toBe("")
    expect(fixed).not.toContain("onPress")
  })
})

describe("both profiles read the same header", () => {
  it("the own profile mounts it and wires its connection pushes through ProfileView", () => {
    expect(VIEW).toMatch(/<ProfileHeader\s+profile=\{profile\}\s+onOpenConnections=\{onOpenConnections\}/)
    expect(OWN).toContain("<ProfileView")
    expect(OWN).toContain("onOpenConnections={onOpenConnections}")
  })

  it("the public profile mounts the SAME header and wires its connection pushes", () => {
    expect(PERSON).toMatch(/<ProfileHeader\s+profile=\{profile\}\s+onOpenConnections=\{onOpenConnections\}/)
    expect(PERSON).not.toContain("ProfileStatsRow")
  })

  it("keeps each host pushing its OWN id, and the shared header pushing nothing", () => {
    expect(OWN).toMatch(/useNavStore\.getState\(\)\.push\(\{ kind: which, id: profile\.id \}\)/)
    expect(PERSON).toMatch(/useNavStore\.getState\(\)\.push\(\{ kind: which, id: profile\.id \}\)/)
    for (const src of [HEADER, VIEW]) expect(src).not.toContain("kind: which")
    expect(HEADER).not.toContain("useNavStore")
  })
})
