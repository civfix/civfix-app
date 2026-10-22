const lightNeutral = {
  paper: "#F4EFE6",
  paper2: "#EAE3D6",
  card: "#FFFDF8",
  cardTint: "#FAF6EE",
  ink: "#211B13",
  ink2: "#5C5546",
  ink3: "#8D8577",
  ink4: "#BDB5A6",
  ink5: "#E6DFD2",
} as const

const darkNeutral = {
  paper: "#17130E",
  paper2: "#211C15",
  card: "#2A241C",
  cardTint: "#332C22",
  ink: "#F1EAE0",
  ink2: "#BDB4A4",
  ink3: "#948C7F",
  ink4: "#4F473C",
  ink5: "#332D25",
} as const

const lightBloom = {
  "50": "#FDEAE7",
  "100": "#FAD0CB",
  "300": "#F5A199",
  "500": "#F0685C",
  "600": "#E4574A",
  "700": "#C74537",
} as const

const lightMoss = {
  "50": "#EAF3E8",
  "100": "#CFE5CB",
  "300": "#98C790",
  "500": "#63A45A",
  "600": "#4C8A47",
  "700": "#2F7D46",
} as const

const lightSun = {
  "50": "#F8EED3",
  "100": "#EDDCAC",
  "300": "#E7C155",
  "500": "#D9A21B",
  "600": "#B98A14",
  "700": "#81610E",
} as const

const lightSky = {
  "50": "#E9F1FA",
  "100": "#CFE0F1",
  "300": "#A5C6E6",
  "500": "#74A9D8",
  "600": "#4E86BE",
  "700": "#356291",
} as const

const lightLilac = {
  "50": "#F0EAFA",
  "500": "#9B7ED9",
  "600": "#7A5CC0",
  "700": "#7457B6",
} as const

const darkBloom = {
  "50": "#3A211E",
  "100": "#4C2A26",
  "300": "#B25549",
  "500": "#F4796C",
  "600": "#F79185",
  "700": "#FAB0A7",
} as const

const darkMoss = {
  "50": "#1F2E1D",
  "100": "#2A3F27",
  "300": "#5E8F57",
  "500": "#78B56E",
  "600": "#93C78A",
  "700": "#A9D6A1",
} as const

const darkSun = {
  "50": "#332A14",
  "100": "#4A3C18",
  "300": "#B08A28",
  "500": "#E3B138",
  "600": "#F0C455",
  "700": "#F5D480",
} as const

const darkSky = {
  "50": "#1B2733",
  "100": "#243646",
  "300": "#5A87B0",
  "500": "#8BB9E2",
  "600": "#A6CAEA",
  "700": "#C2DBF1",
} as const

const darkLilac = {
  "50": "#2B2438",
  "500": "#AE95E2",
  "600": "#C3B0EB",
  "700": "#D5C7F1",
} as const

const lightCategory = {
  trash: "#776C60",
  recycling: lightMoss["500"],
  graffiti: lightLilac["500"],
  hazard: lightBloom["600"],
  encampment: "#3E9E8E",
  water: lightSky["500"],
  other: lightNeutral.ink3,
} as const

const darkCategory = {
  trash: "#A89C8E",
  recycling: darkMoss["500"],
  graffiti: "#B79FE6",
  hazard: darkBloom["500"],
  encampment: "#5EBBAA",
  water: darkSky["500"],
  other: "#A39B8D",
} as const

// One job per role. The values are the cream ground and terracotta accent the app has always worn:
// the action is the brand coral, and selection (filter chips, an active map control) is ink.
const lightRole = {
  bg: lightNeutral.paper,
  bgGrouped: lightNeutral.paper,
  surface: lightNeutral.card,
  fill: lightNeutral.paper2,
  fillPressed: lightNeutral.ink5,
  separator: lightNeutral.ink5,
  outline: lightNeutral.ink4,
  text: lightNeutral.ink,
  text2: lightNeutral.ink2,
  text3: lightNeutral.ink3,
  action: lightBloom["500"],
  onAction: "#FFFFFF",
  // White on coral is 3.07:1, so the primary button's label is ink.
  onCta: lightNeutral.ink,
  actionText: "#B03A2C",
  selected: lightNeutral.ink,
  onSelected: lightNeutral.card,
  verified: lightSky["600"],
  info: lightSky["700"],
  // Messaging's own green: joining a chat, picking its members, choosing who can see it.
  messaging: lightMoss["500"],
  danger: "#A62F22",
  onDanger: "#FFFFFF",
  dangerWash: "#F9E4E1",
  success: lightMoss["700"],
  warning: "#A77B0A",
  scrim: "rgba(26,23,20,0.45)",
  scrimLightbox: "rgba(26,23,20,0.92)",
  overlayOnMedia: "rgba(26,23,20,0.55)",
  onMedia: "#FFFFFF",
  pressed: "rgba(33,27,19,0.06)",
  onActionFill: "rgba(255,255,255,0.14)",
  onActionLine: "rgba(255,255,255,0.28)",
  onActionMuted: "rgba(255,255,255,0.78)",
  actionWash: "rgba(240,104,92,0.12)",
} as const

const darkRole = {
  bg: darkNeutral.paper,
  bgGrouped: darkNeutral.paper,
  surface: darkNeutral.card,
  fill: darkNeutral.paper2,
  fillPressed: darkNeutral.ink5,
  separator: darkNeutral.ink5,
  outline: darkNeutral.ink4,
  text: darkNeutral.ink,
  text2: darkNeutral.ink2,
  text3: darkNeutral.ink3,
  action: darkBloom["500"],
  onAction: darkNeutral.paper,
  onCta: darkNeutral.paper,
  actionText: darkBloom["600"],
  selected: darkNeutral.ink,
  onSelected: darkNeutral.card,
  verified: darkSky["500"],
  info: darkSky["700"],
  messaging: darkMoss["500"],
  danger: "#FFB4AB",
  onDanger: darkNeutral.paper,
  dangerWash: darkBloom["50"],
  success: darkMoss["700"],
  warning: "#F5D27A",
  scrim: "rgba(0,0,0,0.60)",
  scrimLightbox: "rgba(0,0,0,0.94)",
  overlayOnMedia: "rgba(0,0,0,0.70)",
  onMedia: "#FFFFFF",
  pressed: "rgba(241,234,224,0.08)",
  onActionFill: "rgba(23,19,14,0.14)",
  onActionLine: "rgba(23,19,14,0.28)",
  onActionMuted: "rgba(23,19,14,0.78)",
  actionWash: "rgba(244,121,108,0.16)",
} as const

export const tokens = {
  color: {
    role: lightRole,
    brand: {
      bloom: lightBloom["500"],
      moss: lightMoss["500"],
      sun: lightSun["500"],
      sunDark: lightSun["600"],
      sky: lightSky["500"],
      lilac: lightLilac["500"],
    },
    bloom: lightBloom,
    moss: lightMoss,
    sun: lightSun,
    sky: lightSky,
    lilac: lightLilac,
    chipInk: {
      bloom: "#BD4234",
      moss: "#2D7743",
      sun: lightSun["700"],
      sky: lightSky["700"],
      lilac: lightLilac["700"],
    },
    semantic: {
      selectedFill: lightRole.selected,
      selectedInk: lightRole.onSelected,
      dangerInk: lightRole.danger,
      dangerFill: lightRole.danger,
      onDanger: lightRole.onDanger,
      dangerWash: lightRole.dangerWash,
      successInk: lightRole.success,
      successWash: lightMoss["50"],
      chartInk: lightMoss["600"],
      chartInkMuted: lightRole.outline,
      chartTrack: lightRole.fill,
    },
    neutral: lightNeutral,
    category: lightCategory,
    cleanup: lightSun["500"],
  },
  scan: {
    qrInk: "#000000",
    qrPaper: "#FFFFFF",
  },
  font: {
    display: "Hanken Grotesk",
    body: "Hanken Grotesk",
    mono: "JetBrains Mono",
  },
  // Seven named styles, integer sizes, fixed line heights in the same unit (React Native cannot use
  // unitless line heights). Tracking only on the two titles.
  type: {
    title1: { size: 28, line: 34, weight: 700, tracking: -0.4 },
    title2: { size: 20, line: 25, weight: 700, tracking: -0.2 },
    title3: { size: 17, line: 22, weight: 600, tracking: 0 },
    headline: { size: 15, line: 20, weight: 600, tracking: 0 },
    body: { size: 15, line: 21, weight: 400, tracking: 0 },
    footnote: { size: 13, line: 18, weight: 400, tracking: 0 },
    caption: { size: 12, line: 16, weight: 400, tracking: 0 },
  },
  // Legacy scales kept verbatim for the registry consumers (civfix-admin Tailwind, backend email);
  // civfix-app sets type only through `type`.
  fontSize: {
    "12": "0.75rem",
    "13": "0.8125rem",
    "14": "0.875rem",
    "15": "0.9375rem",
    "16": "1rem",
    "18": "1.125rem",
    "20": "1.25rem",
    "24": "1.5rem",
    "30": "1.875rem",
    "38": "2.375rem",
    "48": "3rem",
    "64": "4rem",
  },
  lineHeight: {
    tight: 1.05,
    snug: 1.2,
    base: 1.45,
    loose: 1.6,
  },
  tracking: {
    tight: "-0.02em",
    snug: "-0.01em",
    base: "0",
    wide: "0.06em",
  },
  space: {
    hair: 2,
    "1": 4,
    "2": 8,
    "3": 12,
    "4": 16,
    "5": 20,
    "6": 24,
    "8": 32,
    "10": 40,
    "12": 48,
    "16": 64,
  },
  radius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    "2xl": 24,
    pill: 999,
    pin: "50% 50% 50% 4px",
  },
  // No coloured shadows or glows; the shadow ink is the warm near-black of the ink ramp. Level 1 (`s1`)
  // floats a control over the map, level 2
  // (`s3`) lifts a sheet, popover or toast; s2/s4 remain for registry consumers.
  shadow: {
    s1: "0 1px 2px rgba(26,23,20,0.10), 0 2px 6px rgba(26,23,20,0.08)",
    s2: "0 2px 4px rgba(26,23,20,0.08), 0 6px 14px rgba(26,23,20,0.08)",
    s3: "0 4px 12px rgba(26,23,20,0.10), 0 16px 32px rgba(26,23,20,0.12)",
    s4: "0 8px 20px rgba(26,23,20,0.12), 0 28px 56px rgba(26,23,20,0.16)",
    pin: "0 1px 2px rgba(26,23,20,0.30), 0 2px 6px rgba(26,23,20,0.18)",
    sheenTop: "none",
    ring: "0 0 0 3px rgba(240,104,92,0.30)",
  },
  motion: {
    ease: {
      out: "cubic-bezier(0.22,1,0.36,1)",
      spring: "cubic-bezier(0.22,1,0.36,1)",
      inOut: "cubic-bezier(0.65,0,0.35,1)",
    },
    dur: {
      d1: 120,
      d2: 200,
      d3: 250,
      d4: 250,
    },
  },
} as const

export type Tokens = typeof tokens

type WidenLeaves<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : T[K] extends number ? number : WidenLeaves<T[K]>
}

export type ColorPalette = WidenLeaves<typeof tokens.color>
export type ColorRoles = WidenLeaves<typeof lightRole>
export type ShadowTokens = WidenLeaves<typeof tokens.shadow>
export type ColorSchemeName = "light" | "dark"
export type TypeStyleName = keyof typeof tokens.type
export type TypeStyleSpec = { readonly size: number; readonly line: number; readonly weight: number; readonly tracking: number }

export const darkColor: ColorPalette = {
  role: darkRole,
  brand: {
    bloom: darkBloom["500"],
    moss: darkMoss["500"],
    sun: darkSun["500"],
    sunDark: darkSun["600"],
    sky: darkSky["500"],
    lilac: darkLilac["500"],
  },
  bloom: darkBloom,
  moss: darkMoss,
  sun: darkSun,
  sky: darkSky,
  lilac: darkLilac,
  chipInk: {
    bloom: darkBloom["700"],
    moss: darkMoss["700"],
    sun: darkSun["700"],
    sky: darkSky["700"],
    lilac: darkLilac["700"],
  },
  semantic: {
    selectedFill: darkRole.selected,
    selectedInk: darkRole.onSelected,
    dangerInk: darkRole.danger,
    dangerFill: darkRole.danger,
    onDanger: darkRole.onDanger,
    dangerWash: darkRole.dangerWash,
    successInk: darkRole.success,
    successWash: darkMoss["50"],
    chartInk: "#5FA05A",
    chartInkMuted: darkRole.outline,
    chartTrack: darkRole.fill,
  },
  neutral: darkNeutral,
  category: darkCategory,
  cleanup: darkSun["500"],
}

// Dark mode separates level 1 with a hairline, not a shadow, so the dark shadows only carry level 2.
export const darkShadow: ShadowTokens = {
  s1: "0 1px 2px rgba(0,0,0,0.40)",
  s2: "0 2px 6px rgba(0,0,0,0.45), 0 8px 16px rgba(0,0,0,0.35)",
  s3: "0 6px 16px rgba(0,0,0,0.50), 0 18px 36px rgba(0,0,0,0.45)",
  s4: "0 10px 24px rgba(0,0,0,0.55), 0 30px 60px rgba(0,0,0,0.50)",
  pin: "0 1px 2px rgba(0,0,0,0.60), 0 2px 6px rgba(0,0,0,0.40)",
  sheenTop: "none",
  ring: "0 0 0 3px rgba(244,121,108,0.40)",
}

export const colorSchemes: Readonly<Record<ColorSchemeName, ColorPalette>> = {
  light: tokens.color,
  dark: darkColor,
}

export const shadowSchemes: Readonly<Record<ColorSchemeName, ShadowTokens>> = {
  light: tokens.shadow,
  dark: darkShadow,
}

export const color = tokens.color
export const font = tokens.font
export const type = tokens.type
export const fontSize = tokens.fontSize
export const lineHeight = tokens.lineHeight
export const tracking = tokens.tracking
export const space = tokens.space
export const radius = tokens.radius
export const shadow = tokens.shadow
export const motion = tokens.motion

export type CategoryColorKey = keyof typeof tokens.color.category

export const cleanupColor: string = tokens.color.cleanup

export const qrInk: string = tokens.scan.qrInk

export const qrPaper: string = tokens.scan.qrPaper

export function cleanupColorFor(scheme: ColorSchemeName): string {
  return colorSchemes[scheme].cleanup
}

/** Any category string is accepted; one with no palette entry falls back to the `other` colour. */
export function categoryColor(category: string, scheme: ColorSchemeName = "light"): string {
  const map = colorSchemes[scheme].category as Record<string, string>
  return map[category] ?? colorSchemes[scheme].category.other
}
