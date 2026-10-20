import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/** The named type styles the Tailwind config generates from the token type scale (`text-body`, …). */
const TYPE_STYLES = new Set(["title1", "title2", "title3", "headline", "body", "footnote", "caption"])

/**
 * tailwind-merge only knows Tailwind's stock font-size names, so without this it reads `text-token-<n>` and
 * the named type styles as colours, and drops a `text-console-*` colour that shares the string (every
 * primary console button rendered its label in the fill colour).
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: [(value: string) => /^token-\d+$/.test(value) || TYPE_STYLES.has(value)] }],
    },
  },
})

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
