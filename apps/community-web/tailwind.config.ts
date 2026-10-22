import type { Config } from "tailwindcss"
import animate from "tailwindcss-animate"
import { tokens } from "@civfix/tokens"
import { Z_LAYERS } from "./src/styles/z-layers"

const { color, radius, space, type } = tokens

const px = (n: number): string => `${n}px`

const ms = (n: number): string => `${n}ms`

export type SchemeColor = (utils: { opacityValue?: string }) => string

const schemeVar = (name: string): string =>
  ((({ opacityValue }: { opacityValue?: string }) =>
    opacityValue === undefined
      ? `var(${name})`
      : `color-mix(in srgb, var(${name}) calc(${opacityValue} * 100%), transparent)`) satisfies SchemeColor) as unknown as string

const hueRamp = (hue: string) => ({
  50: schemeVar(`--${hue}-50`),
  100: schemeVar(`--${hue}-100`),
  300: schemeVar(`--${hue}-300`),
  500: schemeVar(`--${hue}`),
  600: schemeVar(`--${hue}-600`),
  700: schemeVar(`--${hue}-700`),
})

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: px(space["4"]),
    },
    extend: {
      colors: {
        border: schemeVar("--shadcn-border"),
        input: schemeVar("--input"),
        ring: schemeVar("--ring"),
        background: schemeVar("--background"),
        foreground: schemeVar("--foreground"),
        primary: {
          DEFAULT: schemeVar("--primary"),
          foreground: schemeVar("--primary-foreground"),
        },
        secondary: {
          DEFAULT: schemeVar("--secondary"),
          foreground: schemeVar("--secondary-foreground"),
        },
        destructive: {
          DEFAULT: schemeVar("--destructive"),
          foreground: schemeVar("--destructive-foreground"),
        },
        muted: {
          DEFAULT: schemeVar("--muted"),
          foreground: schemeVar("--muted-foreground"),
        },
        accent: {
          DEFAULT: schemeVar("--shadcn-accent"),
          foreground: schemeVar("--shadcn-accent-foreground"),
        },
        popover: {
          DEFAULT: schemeVar("--popover"),
          foreground: schemeVar("--popover-foreground"),
        },
        card: {
          DEFAULT: schemeVar("--shadcn-card"),
          foreground: schemeVar("--shadcn-card-foreground"),
        },

        surface: schemeVar("--surface"),
        fill: schemeVar("--fill"),
        separator: schemeVar("--separator"),
        outline: schemeVar("--outline"),
        text: {
          DEFAULT: schemeVar("--text"),
          2: schemeVar("--text2"),
          3: schemeVar("--text3"),
        },
        action: {
          DEFAULT: schemeVar("--action"),
          foreground: schemeVar("--on-action"),
          cta: schemeVar("--on-cta"),
          text: schemeVar("--action-text"),
        },
        selected: {
          DEFAULT: schemeVar("--selected"),
          foreground: schemeVar("--on-selected"),
        },
        verified: schemeVar("--verified"),
        danger: {
          DEFAULT: schemeVar("--danger"),
          foreground: schemeVar("--on-danger"),
          wash: schemeVar("--danger-wash"),
        },
        success: schemeVar("--success"),
        warning: schemeVar("--warning"),

        bloom: hueRamp("bloom"),
        moss: hueRamp("moss"),
        sun: hueRamp("sun"),
        sky: hueRamp("sky"),
        lilac: {
          50: schemeVar("--lilac-50"),
          500: schemeVar("--lilac"),
          600: schemeVar("--lilac-600"),
          700: schemeVar("--lilac-700"),
        },

        brand: color.brand,

        paper: schemeVar("--paper"),
        paper2: schemeVar("--paper-2"),
        cardflat: schemeVar("--card"),
        cardTint: schemeVar("--card-tint"),
        ink: {
          DEFAULT: schemeVar("--ink"),
          2: schemeVar("--ink-2"),
          3: schemeVar("--ink-3"),
          4: schemeVar("--ink-4"),
          5: schemeVar("--ink-5"),
        },

        cat: {
          trash: schemeVar("--cat-trash"),
          recycling: schemeVar("--cat-recycling"),
          graffiti: schemeVar("--cat-graffiti"),
          hazard: schemeVar("--cat-hazard"),
          encampment: schemeVar("--cat-encampment"),
          water: schemeVar("--cat-water"),
          other: schemeVar("--cat-other"),
        },

        cleanup: schemeVar("--cat-cleanup"),

        console: {
          surface: schemeVar("--console-surface"),
          "surface-alt": schemeVar("--console-surface-alt"),
          quiet: schemeVar("--console-quiet"),
          tint: schemeVar("--console-tint"),
          canvas: schemeVar("--console-canvas"),
          line: schemeVar("--console-line"),
          "line-strong": schemeVar("--console-line-strong"),
          accent: schemeVar("--console-accent"),
          scrim: schemeVar("--console-scrim"),
          "toast-surface": schemeVar("--console-toast-surface"),
          "toast-ink": schemeVar("--console-toast-ink"),
          "toast-ink-dim": schemeVar("--console-toast-ink-dim"),
          ink: {
            DEFAULT: schemeVar("--console-ink"),
            2: schemeVar("--console-ink-2"),
            3: schemeVar("--console-ink-3"),
          },
          bloom: { soft: schemeVar("--console-hue-bloom-soft"), strong: schemeVar("--console-hue-bloom-strong") },
          moss: { soft: schemeVar("--console-hue-moss-soft"), strong: schemeVar("--console-hue-moss-strong") },
          sun: { soft: schemeVar("--console-hue-sun-soft"), strong: schemeVar("--console-hue-sun-strong") },
          sky: { soft: schemeVar("--console-hue-sky-soft"), strong: schemeVar("--console-hue-sky-strong") },
          lilac: { soft: schemeVar("--console-hue-lilac-soft"), strong: schemeVar("--console-hue-lilac-strong") },
        },
      },

      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },

      // The seven named text styles with their fixed line heights; weight comes from font-normal /
      // font-semibold / font-bold so a class never carries two weights.
      fontSize: Object.fromEntries(
        Object.entries(type).map(([name, spec]) => [
          name,
          [px(spec.size), { lineHeight: px(spec.line), letterSpacing: spec.tracking ? px(spec.tracking) : "0" }],
        ]),
      ),

      spacing: Object.fromEntries(
        Object.entries(space).map(([k, v]) => [`token-${k}`, px(v)]),
      ),

      borderRadius: {
        lg: px(radius.lg),
        xl: px(radius.xl),
        md: px(radius.md),
        sm: px(radius.sm),
        xs: px(radius.xs),
        pill: px(radius.pill),
      },

      boxShadow: {
        s1: "var(--shadow-1)",
        s3: "var(--shadow-2)",
        pin: "var(--shadow-pin)",
        ring: "var(--focus-ring)",
        "console-1": "var(--console-shadow-1)",
        "console-2": "var(--console-shadow-2)",
        "console-3": "var(--console-shadow-3)",
        "console-4": "var(--console-shadow-4)",
        "console-ring": "var(--console-shadow-ring)",
      },

      zIndex: Object.fromEntries(
        Object.entries(Z_LAYERS).map(([layer, z]) => [layer, String(z)]),
      ),

      transitionTimingFunction: {
        out: tokens.motion.ease.out,
        "in-out": tokens.motion.ease.inOut,
      },

      transitionDuration: {
        d1: ms(tokens.motion.dur.d1),
        d2: ms(tokens.motion.dur.d2),
        d3: ms(tokens.motion.dur.d3),
      },
    },
  },
  corePlugins: {
    backgroundOpacity: false,
    textOpacity: false,
    borderOpacity: false,
    divideOpacity: false,
    ringOpacity: false,
    placeholderOpacity: false,
  },
  plugins: [animate],
}

export default config
