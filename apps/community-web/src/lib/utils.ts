import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * tailwind-merge only knows Tailwind's stock font-size names and radii, so without this it reads
 * `text-token-<n>` as a colour and drops a `text-console-*` colour that shares the string, and it keeps a
 * variant's `rounded-sm` beside a caller's `rounded-pill` instead of letting the later one win.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: [(value: string) => /^token-\d+$/.test(value)] }],
      rounded: [{ rounded: ["pill"] }],
    },
  },
})

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
