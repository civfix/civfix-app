// The ground is white so the CARTO basemap is the only warm field on screen and text keeps AA outdoors;
// grouped (settings-shaped) screens step to one neutral grey, never a tint.
const lightNeutral = {
  paper: "#FFFFFF",
  paper2: "#F2F2F0",
  card: "#FFFFFF",
  cardTint: "#F2F2F0",
  ink: "#1A1917",
  ink2: "#55524D",
  ink3: "#6B6862",
  ink4: "#8C8983",
  ink5: "#E3E2DF",
} as const

const darkNeutral = {
  paper: "#121211",
  paper2: "#232321",
  card: "#1C1C1A",
  cardTint: "#232321",
  ink: "#F2F1EE",
  ink2: "#BDBAB4",
  ink3: "#9A9790",
  ink4: "#6E6B66",
  ink5: "#2E2D2B",
} as const

// The hue ramps now only feed the wordmark and the registry consumers that still read them
// (civfix-admin's Tailwind theme, the backend email layout). civfix-app UI reads `role` and `category`.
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

// Category colours are tuned for discrimination on the basemap (each >= 3:1 on Voyager #F5F3EE and
// Dark Matter #0E0E0E), not for harmony with the chrome. Eight hues cannot all clear dE 15 at pin size,
// so a pin always carries its category glyph as well.
const lightCategory = {
  trash: "#6B5E50",
  recycling: "#2E9B4A",
  graffiti: "#8A5CD6",
  hazard: "#D92D20",
  encampment: "#0E8C8C",
  water: "#2F7FD1",
  other: "#8A8780",
} as const

const darkCategory = {
  trash: "#B8A894",
  recycling: "#5CC277",
  graffiti: "#B79FF0",
  hazard: "#FF6B5E",
  encampment: "#3CC4C4",
  water: "#6FB2F2",
  other: "#8F8C86",
} as const

// One job per role. The action colour is ink because every hue on the map already means a category;
// red is reserved for danger and the hazard pin; coral (`brand.bloom`) is the wordmark only.
const lightRole = {
  bg: lightNeutral.paper,
  bgGrouped: lightNeutral.paper2,
  surface: lightNeutral.card,
  fill: lightNeutral.paper2,
  fillPressed: "#E6E5E1",
  separator: lightNeutral.ink5,
  outline: lightNeutral.ink4,
  text: lightNeutral.ink,
  text2: lightNeutral.ink2,
  text3: lightNeutral.ink3,
  action: lightNeutral.ink,
  onAction: "#FFFFFF",
  danger: "#B42318",
  onDanger: "#FFFFFF",
  dangerWash: "#FDECEA",
  success: "#2F7D46",
  warning: "#81610E",
  scrim: "rgba(0,0,0,0.40)",
  scrimLightbox: "rgba(0,0,0,0.92)",
  overlayOnMedia: "rgba(0,0,0,0.55)",
  onMedia: "#FFFFFF",
  pressed: "rgba(0,0,0,0.06)",
  onActionFill: "rgba(255,255,255,0.14)",
  onActionLine: "rgba(255,255,255,0.28)",
  onActionMuted: "rgba(255,255,255,0.72)",
  actionWash: "rgba(26,25,23,0.12)",
} as const

const darkRole = {
  bg: darkNeutral.paper,
  bgGrouped: darkNeutral.paper,
  surface: darkNeutral.card,
  fill: darkNeutral.paper2,
  fillPressed: "#2C2C2A",
  separator: darkNeutral.ink5,
  outline: darkNeutral.ink4,
  text: darkNeutral.ink,
  text2: darkNeutral.ink2,
  text3: darkNeutral.ink3,
  action: darkNeutral.ink,
  onAction: darkNeutral.paper,
  danger: "#FF8A80",
  onDanger: darkNeutral.paper,
  dangerWash: "#3A1F1C",
  success: "#8FD19A",
  warning: "#F5D480",
  scrim: "rgba(0,0,0,0.60)",
  scrimLightbox: "rgba(0,0,0,0.94)",
  overlayOnMedia: "rgba(0,0,0,0.55)",
  onMedia: "#FFFFFF",
  pressed: "rgba(255,255,255,0.08)",
  onActionFill: "rgba(0,0,0,0.08)",
  onActionLine: "rgba(0,0,0,0.20)",
  onActionMuted: "rgba(18,18,17,0.68)",
  actionWash: "rgba(242,241,238,0.16)",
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
      selectedFill: lightRole.action,
      selectedInk: lightRole.onAction,
      dangerInk: lightRole.danger,
      dangerFill: lightRole.danger,
      onDanger: lightRole.onDanger,
      dangerWash: lightRole.dangerWash,
      successInk: lightRole.success,
      successWash: lightRole.fill,
      chartInk: lightRole.text,
      chartInkMuted: lightRole.outline,
      chartTrack: lightRole.fill,
    },
    neutral: lightNeutral,
    category: lightCategory,
    cleanup: "#B07800",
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
  // Neutral only: no coloured shadows or glows. Level 1 (`s1`) floats a control over the map, level 2
  // (`s3`) lifts a sheet, popover or toast; s2/s4 remain for registry consumers.
  shadow: {
    s1: "0 1px 2px rgba(0,0,0,0.10), 0 2px 6px rgba(0,0,0,0.08)",
    s2: "0 2px 4px rgba(0,0,0,0.08), 0 6px 14px rgba(0,0,0,0.08)",
    s3: "0 4px 12px rgba(0,0,0,0.10), 0 16px 32px rgba(0,0,0,0.12)",
    s4: "0 8px 20px rgba(0,0,0,0.12), 0 28px 56px rgba(0,0,0,0.16)",
    pin: "0 1px 2px rgba(0,0,0,0.30), 0 2px 6px rgba(0,0,0,0.18)",
    sheenTop: "none",
    ring: "0 0 0 3px #1A1917",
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
    selectedFill: darkRole.action,
    selectedInk: darkRole.onAction,
    dangerInk: darkRole.danger,
    dangerFill: darkRole.danger,
    onDanger: darkRole.onDanger,
    dangerWash: darkRole.dangerWash,
    successInk: darkRole.success,
    successWash: darkRole.fill,
    chartInk: darkRole.text,
    chartInkMuted: darkRole.outline,
    chartTrack: darkRole.fill,
  },
  neutral: darkNeutral,
  category: darkCategory,
  cleanup: "#F2B630",
}

// Dark mode separates level 1 with a hairline, not a shadow, so the dark shadows only carry level 2.
export const darkShadow: ShadowTokens = {
  s1: "0 1px 2px rgba(0,0,0,0.40)",
  s2: "0 2px 6px rgba(0,0,0,0.45), 0 8px 16px rgba(0,0,0,0.35)",
  s3: "0 6px 16px rgba(0,0,0,0.50), 0 18px 36px rgba(0,0,0,0.45)",
  s4: "0 10px 24px rgba(0,0,0,0.55), 0 30px 60px rgba(0,0,0,0.50)",
  pin: "0 1px 2px rgba(0,0,0,0.60), 0 2px 6px rgba(0,0,0,0.40)",
  sheenTop: "none",
  ring: "0 0 0 3px #F2F1EE",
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
