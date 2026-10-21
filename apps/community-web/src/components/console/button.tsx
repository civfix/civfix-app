"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export type ConsoleButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
export type ConsoleButtonSize = "sm" | "md" | "lg" | "icon"

// The quiet fill is `--console-quiet`, which follows the ground the button sits on (globals.css): `fill` on a
// surface, `surface` on the grouped canvas, as the app's `Button ground="grouped"` does. `fill` on the canvas
// is ~1:1 and the button would read as bare text.
const QUIET = "bg-console-quiet text-console-ink"
const QUIET_DISABLED = "disabled:bg-console-quiet disabled:text-console-ink-3"

const VARIANT_CLASSES: Record<ConsoleButtonVariant, string> = {
  primary: cn("bg-console-ink text-console-surface", QUIET_DISABLED),
  secondary: cn(QUIET, QUIET_DISABLED),
  // `outline` is the same quiet pill: the console once drew a bordered box here, and the app has no such button.
  outline: cn(QUIET, QUIET_DISABLED),
  ghost: "text-console-ink-2 hover:text-console-ink disabled:text-console-ink-3",
  destructive: cn("bg-console-bloom-strong text-console-surface", QUIET_DISABLED),
}

const SIZE_CLASSES: Record<ConsoleButtonSize, string> = {
  sm: "h-8 rounded-pill px-token-3 text-footnote",
  md: "h-10 rounded-pill px-token-4 text-body",
  lg: "h-11 rounded-pill px-token-5 text-body",
  icon: "h-8 w-8 rounded-sm",
}

export interface ConsoleButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ConsoleButtonVariant
  size?: ConsoleButtonSize
}

/**
 * The app's `Button` for the console's DOM. Disabled is the quiet fill with tertiary ink, never opacity, so a
 * disabled primary does not pass for a grey slab. Hover and press are a layer of the label's own colour
 * (the app's STATE_LAYER_HOVER / STATE_LAYER_PRESSED, 8% and 12%), painted under the label.
 */
export const ConsoleButton = React.forwardRef<HTMLButtonElement, ConsoleButtonProps>(
  ({ variant = "primary", size = "md", type = "button", className, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "relative isolate inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition-colors duration-d1 ease-out focus-visible:outline-none focus-visible:shadow-console-ring disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-current before:opacity-0 before:transition-opacity before:duration-d1 enabled:hover:before:opacity-[0.08] enabled:active:before:opacity-[0.12]",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  ),
)
ConsoleButton.displayName = "ConsoleButton"

export interface ConsoleIconButtonProps extends ConsoleButtonProps {
  label: string
}

export const ConsoleIconButton = React.forwardRef<HTMLButtonElement, ConsoleIconButtonProps>(
  ({ label, variant = "ghost", size = "icon", ...props }, ref) => (
    <ConsoleButton ref={ref} aria-label={label} title={label} variant={variant} size={size} {...props} />
  ),
)
ConsoleIconButton.displayName = "ConsoleIconButton"
