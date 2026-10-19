import { readFileSync } from "node:fs"
import { colorSchemes, tokens } from "@civfix/tokens"
import { tokenStylesheet } from "@civfix/tokens/css"
import { describe, expect, it } from "vitest"
import config from "../../tailwind.config"
import type { SchemeColor } from "../../tailwind.config"

const CSS = readFileSync(new URL("./design.css", import.meta.url), "utf8")
const GLOBALS = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8")

const GENERATED = readFileSync(new URL("./tokens.generated.css", import.meta.url), "utf8")

function rootBlock(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`)
  expect(start, selector).toBeGreaterThan(-1)
  return source.slice(start, source.indexOf("\n}", start))
}

function declarations(block: string): Map<string, string> {
  return new Map([...block.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1] as string, (m[2] as string).trim()]))
}

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|rgba?\(/

describe("tokens.generated.css is the token sheet, generated, never hand-edited", () => {
  it("matches what @civfix/tokens generates today (run `pnpm --filter community-web tokens:css`)", () => {
    expect(GENERATED).toBe(tokenStylesheet())
  })

  it("defines every colour role in both schemes", () => {
    const light = declarations(rootBlock(GENERATED, ":root"))
    const dark = declarations(rootBlock(GENERATED, ":root.dark"))
    for (const [name, value] of Object.entries(colorSchemes.light.role)) {
      const css = `--${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}`
      expect(light.get(css), css).toBe(value)
      expect(dark.get(css), css).toBe(colorSchemes.dark.role[name as keyof typeof colorSchemes.dark.role])
    }
    expect(light.get("--cat-hazard")).toBe(colorSchemes.light.category.hazard)
    expect(dark.get("--cat-cleanup")).toBe(colorSchemes.dark.cleanup)
  })
})

describe("design.css re-types no token", () => {
  it("maps every legacy name the DOM pages read onto a role variable, in one :root block", () => {
    const names = declarations(rootBlock(CSS, "\n:root"))
    expect(names.size).toBeGreaterThan(0)
    for (const [name, value] of names) {
      expect(value, name).not.toMatch(COLOR_LITERAL)
    }
    expect(CSS).not.toContain(":root.dark {")
  })

  it("keeps hex literals out of every rule but Apple's vendor-mandated sign-in pill", () => {
    const literals = [...CSS.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0])
    expect(new Set(literals)).toEqual(new Set(["#000", "#fff", "#1a1a1a"]))
  })

  it("paints the shell from the ground role", () => {
    expect(CSS).toMatch(/\.cf-shell\s*\{[^}]*background:\s*var\(--bg\)/)
  })

  it("pads every page outside the shell by all four safe areas once, at the body", () => {
    const rule = CSS.match(/body:not\(:has\(\.cf-shell\)\)\s*\{([^}]*)\}/)
    expect(rule).not.toBeNull()
    const body = rule?.[1] ?? ""
    expect(body).toMatch(/height:\s*auto;/)
    expect(body).toMatch(/min-height:\s*100%;/)
    expect(body.replace(/\s+/g, " ")).toContain(
      "padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);",
    )
    expect(CSS.match(/safe-area-inset-bottom/g)).toHaveLength(1)
  })

  it("keeps the shell clear of a landscape notch by consuming the side safe areas at the frame", () => {
    expect(CSS).toMatch(/\.cf-shell\s*\{[^}]*left:\s*env\(safe-area-inset-left, 0px\)/)
    expect(CSS).toMatch(/\.cf-shell\s*\{[^}]*right:\s*env\(safe-area-inset-right, 0px\)/)
  })
})

describe("tailwind neutral colours stay legal without an opacity modifier", () => {
  const colors = (config.theme?.extend?.colors ?? {}) as Record<string, unknown>

  function resolve(path: readonly string[]): SchemeColor {
    let node: unknown = colors
    for (const key of path) node = (node as Record<string, unknown>)[key]
    expect(typeof node, path.join(".")).toBe("function")
    return node as SchemeColor
  }

  const NEUTRAL_UTILITIES = [
    [["paper"], "--paper"],
    [["paper2"], "--paper-2"],
    [["surface"], "--surface"],
    [["fill"], "--fill"],
    [["separator"], "--separator"],
    [["text", "DEFAULT"], "--text"],
    [["text", "2"], "--text2"],
    [["text", "3"], "--text3"],
    [["action", "DEFAULT"], "--action"],
    [["danger", "DEFAULT"], "--danger"],
    [["primary", "DEFAULT"], "--primary"],
  ] as const

  const HUE_UTILITIES = [
    [["bloom", "500"], "--bloom"],
    [["sun", "700"], "--sun-700"],
    [["cat", "hazard"], "--cat-hazard"],
    [["cleanup"], "--cat-cleanup"],
  ] as const

  for (const [path, variable] of [...NEUTRAL_UTILITIES, ...HUE_UTILITIES]) {
    it(`${path.join(".")} resolves to a bare var(${variable})`, () => {
      expect(resolve(path)({})).toBe(`var(${variable})`)
    })
  }

  it("keeps the legacy opacity core plugins off so unmodified utilities stay bare", () => {
    for (const plugin of [
      "backgroundOpacity",
      "textOpacity",
      "borderOpacity",
      "divideOpacity",
      "ringOpacity",
      "placeholderOpacity",
    ]) {
      expect((config.corePlugins as Record<string, boolean>)[plugin], plugin).toBe(false)
    }
  })

  it("only reaches for color-mix when a modifier is present", () => {
    expect(resolve(["paper2"])({ opacityValue: "0.6" })).toBe(
      "color-mix(in srgb, var(--paper-2) calc(0.6 * 100%), transparent)",
    )
  })

  const CONSOLE_UTILITIES = [
    [["console", "surface"], "--console-surface"],
    [["console", "surface-alt"], "--console-surface-alt"],
    [["console", "tint"], "--console-tint"],
    [["console", "canvas"], "--console-canvas"],
    [["console", "line"], "--console-line"],
    [["console", "line-strong"], "--console-line-strong"],
    [["console", "accent"], "--console-accent"],
    [["console", "scrim"], "--console-scrim"],
    [["console", "toast-surface"], "--console-toast-surface"],
    [["console", "toast-ink"], "--console-toast-ink"],
    [["console", "toast-ink-dim"], "--console-toast-ink-dim"],
    [["console", "ink", "DEFAULT"], "--console-ink"],
    [["console", "ink", "2"], "--console-ink-2"],
    [["console", "ink", "3"], "--console-ink-3"],
    [["console", "bloom", "soft"], "--console-hue-bloom-soft"],
    [["console", "bloom", "strong"], "--console-hue-bloom-strong"],
    [["console", "moss", "soft"], "--console-hue-moss-soft"],
    [["console", "moss", "strong"], "--console-hue-moss-strong"],
    [["console", "sun", "soft"], "--console-hue-sun-soft"],
    [["console", "sun", "strong"], "--console-hue-sun-strong"],
    [["console", "sky", "soft"], "--console-hue-sky-soft"],
    [["console", "sky", "strong"], "--console-hue-sky-strong"],
    [["console", "lilac", "soft"], "--console-hue-lilac-soft"],
    [["console", "lilac", "strong"], "--console-hue-lilac-strong"],
  ] as const

  for (const [path, variable] of CONSOLE_UTILITIES) {
    it(`${path.join(".")} answers an opacity modifier instead of emitting nothing`, () => {
      expect(resolve(path)({})).toBe(`var(${variable})`)
      expect(resolve(path)({ opacityValue: "0.4" })).toBe(
        `color-mix(in srgb, var(${variable}) calc(0.4 * 100%), transparent)`,
      )
    })
  }

  it("carries a time unit on every duration step, so the utility is legal CSS", () => {
    const durations = (config.theme?.extend?.transitionDuration ?? {}) as Record<string, string>
    expect(Object.keys(durations)).toEqual(["d1", "d2", "d3"])
    for (const [step, value] of Object.entries(durations)) {
      expect(value, step).toMatch(/^\d+ms$/)
    }
    expect(durations.d1).toBe(`${tokens.motion.dur.d1}ms`)
    expect(durations.d3).toBe(`${tokens.motion.dur.d3}ms`)
  })

  it("sets text through the seven named styles, each with its fixed line height", () => {
    const sizes = (config.theme?.extend?.fontSize ?? {}) as Record<string, [string, { lineHeight: string }]>
    expect(Object.keys(sizes)).toEqual(Object.keys(tokens.type))
    for (const [name, [size, rest]] of Object.entries(sizes)) {
      const spec = tokens.type[name as keyof typeof tokens.type]
      expect(size).toBe(`${spec.size}px`)
      expect(rest.lineHeight).toBe(`${spec.line}px`)
    }
  })
})

describe("globals.css shadcn layer is names over the colour roles", () => {
  it("re-types no colour: every shadcn and console colour is a var() of a generated role", () => {
    const block = rootBlock(GLOBALS, "\n  :root")
    const generated = declarations(rootBlock(GENERATED, ":root"))
    for (const [name, value] of declarations(block)) {
      if (!/^--(background|foreground|shadcn-|popover|primary|secondary|muted|destructive|input|ring|console-)/.test(name)) continue
      const ref = /^var\((--[a-z0-9-]+)\)$/.exec(value)?.[1]
      expect(ref, `${name}: ${value}`).toBeDefined()
      expect(generated.has(ref ?? ""), `${name} -> ${ref}`).toBe(true)
    }
    expect(GLOBALS).not.toMatch(/\n  \.dark \{/)
  })

  it("puts the primary, the ring and the action on one ink", () => {
    const block = declarations(rootBlock(GLOBALS, "\n  :root"))
    expect(block.get("--primary")).toBe("var(--action)")
    expect(block.get("--ring")).toBe("var(--action)")
    expect(block.get("--destructive")).toBe("var(--danger)")
  })
})

describe("the shadcn theme and the ported handoff palette never share a variable name", () => {
  function rootNames(source: string): Set<string> {
    return new Set([...source.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1] as string))
  }

  it("a shared name would make Tailwind emit hsl(<flat hex>) and drop the declaration", () => {
    const shared = [...rootNames(GLOBALS)].filter((name) => rootNames(CSS).has(name))
    expect(shared).toEqual([])
  })
})
