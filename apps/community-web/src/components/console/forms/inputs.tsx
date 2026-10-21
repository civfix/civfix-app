"use client"

import { ChevronDown, Search } from "lucide-react"
import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The app's `TextField` outline in DOM (DECISIONS "Form field outlines"): 48pt, a 1px `outline` border (about
 * 3.5:1, where the separator was 1.3:1 and fields vanished in dark), 2px in the action colour on focus (a 1px
 * border plus a 1px inset shadow, so nothing shifts), danger when invalid.
 */
export const CONSOLE_INPUT_CLASSES =
  "h-12 w-full rounded-sm border border-console-line-strong bg-console-surface px-token-3 text-body text-console-ink placeholder:text-console-ink-3 transition-shadow duration-d1 focus:outline-none focus:border-action focus:shadow-[inset_0_0_0_1px_var(--action)] disabled:cursor-not-allowed disabled:bg-console-surface-alt disabled:text-console-ink-3"

const INVALID_CLASSES = "border-danger focus:border-danger focus:shadow-[inset_0_0_0_1px_var(--danger)]"

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
  leadingIcon?: "search"
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  ({ invalid, leadingIcon, className, ...props }, ref) => {
    if (leadingIcon === "search") {
      return (
        <span className="relative block w-full">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-token-2 top-1/2 h-4 w-4 -translate-y-1/2 text-console-ink-3"
          />
          <input
            ref={ref}
            className={cn(
              CONSOLE_INPUT_CLASSES,
              "pl-8",
              invalid && INVALID_CLASSES,
              className,
            )}
            aria-invalid={invalid || undefined}
            {...props}
          />
        </span>
      )
    }
    return (
      <input
        ref={ref}
        className={cn(CONSOLE_INPUT_CLASSES, invalid && INVALID_CLASSES, className)}
        aria-invalid={invalid || undefined}
        {...props}
      />
    )
  },
)
TextInput.displayName = "TextInput"

export interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ invalid, className, rows = 3, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        CONSOLE_INPUT_CLASSES,
        "h-auto py-token-2 leading-normal",
        invalid && INVALID_CLASSES,
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  ),
)
TextArea.displayName = "TextArea"

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: readonly SelectOption[]
  placeholder?: string
  invalid?: boolean
  /** Sizes the wrapper (which carries the chevron) for a select that sits inline instead of filling a form. */
  wrapperClassName?: string
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ options, placeholder, invalid, className, wrapperClassName, value, defaultValue, ...props }, ref) => (
    <span className={cn("relative block w-full", wrapperClassName)}>
      <select
        ref={ref}
        value={value}
        defaultValue={value === undefined ? (defaultValue ?? "") : undefined}
        className={cn(
          CONSOLE_INPUT_CLASSES,
          "appearance-none pr-8",
          invalid && INVALID_CLASSES,
          className,
        )}
        aria-invalid={invalid || undefined}
        {...props}
      >
        {placeholder !== undefined ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-token-2 top-1/2 h-4 w-4 -translate-y-1/2 text-console-ink-3"
      />
    </span>
  ),
)
Select.displayName = "Select"
