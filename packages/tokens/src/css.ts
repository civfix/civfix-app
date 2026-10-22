import {
  colorSchemes,
  shadowSchemes,
  tokens,
  type ColorSchemeName,
  type TypeStyleName,
} from "./design-tokens.js"

const HOST_ACCENT_HUES = ["bloom", "moss", "sun", "sky", "lilac"] as const

function kebab(name: string): string {
  return name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()
}

/** The scheme-dependent custom properties: colour roles, category, wordmark, elevation. */
export function schemeCustomProperties(scheme: ColorSchemeName): Readonly<Record<string, string>> {
  const palette = colorSchemes[scheme]
  const shadows = shadowSchemes[scheme]
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(palette.role)) out[`--${kebab(name)}`] = value
  for (const [name, value] of Object.entries(palette.category)) out[`--cat-${name}`] = value
  out["--cat-cleanup"] = palette.cleanup
  for (const [name, value] of Object.entries(palette.brand)) out[`--brand-${kebab(name)}`] = value
  // The hue ramps exist on web for the event page accent a host picks (contract ThemeAccent) and for the
  // host console's chip ink (globals.css); app chrome reads roles.
  for (const hue of HOST_ACCENT_HUES) {
    for (const [step, value] of Object.entries(palette[hue])) {
      out[step === "500" ? `--${hue}` : `--${hue}-${step}`] = value
    }
  }
  out["--shadow-1"] = shadows.s1
  out["--shadow-2"] = shadows.s3
  out["--shadow-pin"] = shadows.pin
  out["--focus-ring"] = shadows.ring
  return out
}

/** The scheme-independent scales: the seven text styles, spacing and radius. */
export function scaleCustomProperties(): Readonly<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const [name, spec] of Object.entries(tokens.type) as [TypeStyleName, (typeof tokens.type)[TypeStyleName]][]) {
    const key = kebab(name)
    out[`--type-${key}-size`] = `${spec.size}px`
    out[`--type-${key}-line`] = `${spec.line}px`
    out[`--type-${key}-weight`] = String(spec.weight)
    out[`--type-${key}-tracking`] = spec.tracking === 0 ? "0" : `${spec.tracking}px`
  }
  for (const [name, value] of Object.entries(tokens.space)) out[`--space-${name}`] = `${value}px`
  for (const [name, value] of Object.entries(tokens.radius)) {
    if (name === "2xl" || name === "pin") continue
    out[`--radius-${name}`] = `${value}px`
  }
  return out
}

function block(selector: string, props: Readonly<Record<string, string>>): string {
  const lines = Object.entries(props).map(([k, v]) => `  ${k}: ${v};`)
  return `${selector} {\n${lines.join("\n")}\n}\n`
}

/** The whole custom-property sheet a web host imports; `:root.dark` is the class-driven dark scheme. */
export function tokenStylesheet(): string {
  return [
    "/* Generated from @civfix/tokens by `pnpm --filter community-web tokens:css`. Do not edit. */\n",
    block(":root", { ...scaleCustomProperties(), ...schemeCustomProperties("light") }),
    block(":root.dark", schemeCustomProperties("dark")),
  ].join("\n")
}
