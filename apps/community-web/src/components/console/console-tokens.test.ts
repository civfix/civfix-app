import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const GLOBALS = readFileSync(fileURLToPath(new URL("../../app/globals.css", import.meta.url)), "utf8")
const GENERATED = readFileSync(
  fileURLToPath(new URL("../../styles/tokens.generated.css", import.meta.url)),
  "utf8",
)

function consoleVars(): Map<string, string> {
  return new Map(
    [...GLOBALS.matchAll(/(--console-[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1] as string, (m[2] as string).trim()]),
  )
}

const ROLE_NAMES = new Set([...GENERATED.matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1] as string))

describe("--console-* variables are names over the shared roles", () => {
  it("defines every console variable once, as a var() of a generated role, so both schemes follow", () => {
    const vars = consoleVars()
    expect(vars.size).toBeGreaterThan(20)
    for (const [name, value] of vars) {
      const ref = /^var\((--[a-z0-9-]+)\)$/.exec(value)?.[1]
      expect(ref, `${name}: ${value}`).toBeDefined()
      expect(ROLE_NAMES.has(ref ?? ""), `${name} -> ${ref}`).toBe(true)
    }
  })

  it("puts status ink on the neutral fill instead of pastel washes", () => {
    const vars = consoleVars()
    expect(vars.get("--console-hue-bloom-strong")).toBe("var(--danger)")
    expect(vars.get("--console-hue-moss-strong")).toBe("var(--success)")
    expect(vars.get("--console-hue-sun-strong")).toBe("var(--sun-700)")
    expect(vars.get("--console-hue-sky-strong")).toBe("var(--sky-700)")
    expect(vars.get("--console-hue-lilac-strong")).toBe("var(--lilac-700)")
    for (const hue of ["moss", "sun", "sky", "lilac"]) {
      expect(vars.get(`--console-hue-${hue}-soft`)).toBe("var(--fill)")
    }
  })

  it("keeps the console scrim the one translucent scrim token", () => {
    expect(consoleVars().get("--console-scrim")).toBe("var(--scrim)")
  })
})

describe("the quiet fill follows the ground", () => {
  it("is fill on a surface and surface on the grouped canvas or a fill band, as the app's Button ground does", () => {
    expect(GLOBALS).toMatch(/:root,\s*\.bg-console-surface\s*\{\s*--console-quiet:\s*var\(--fill\);/)
    expect(GLOBALS).toMatch(
      /\.bg-console-canvas,\s*\.bg-console-tint,\s*\.bg-console-surface-alt\s*\{\s*--console-quiet:\s*var\(--surface\);/,
    )
  })
})
