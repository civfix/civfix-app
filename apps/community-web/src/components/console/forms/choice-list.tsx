"use client"

import { useId } from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ChoiceListOption<V extends string> {
  value: V
  label: string
  description?: string
}

export interface ChoiceListProps<V extends string> {
  label: string
  value: V
  onChange: (value: V) => void
  options: readonly ChoiceListOption<V>[]
  disabled?: boolean
  /** The section heading above already names the choice; the legend stays for screen readers only. */
  hideLabel?: boolean
  className?: string
  /** Lands on the checked radio, where a radio group takes focus, so an error-summary link can reach the choice. */
  id?: string
}

/**
 * The app's `ChoiceField` for the console: a short set of choices shown whole, each with the line that says
 * what it means, instead of a select whose options (and their meaning) stay hidden until opened. Native radios
 * keep keyboard and screen-reader behaviour; the check mark is the only selected-state drawing.
 */
export function ChoiceList<V extends string>({
  label,
  value,
  onChange,
  options,
  disabled,
  hideLabel = false,
  className,
  id,
}: ChoiceListProps<V>) {
  const name = useId()
  return (
    <fieldset className={cn("flex flex-col gap-token-2", className)} disabled={disabled}>
      <legend className={hideLabel ? "sr-only" : "mb-token-2 text-footnote font-semibold text-console-ink"}>
        {label}
      </legend>
      <div className="overflow-hidden rounded-sm border border-console-line-strong bg-console-surface">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <label
              key={option.value}
              className="flex min-h-12 cursor-pointer items-center gap-token-3 border-b border-console-line px-token-3 py-token-2 last:border-b-0 has-[:focus-visible]:shadow-console-ring"
            >
              <input
                type="radio"
                id={selected ? id : undefined}
                className="sr-only"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-body text-console-ink">{option.label}</span>
                {option.description ? (
                  <span className="block text-caption text-console-ink-3">{option.description}</span>
                ) : null}
              </span>
              <Check
                aria-hidden
                className={cn("h-4 w-4 shrink-0 text-console-ink", selected ? "visible" : "invisible")}
              />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export interface CheckListProps<V extends string> {
  label: string
  values: readonly V[]
  onChange: (values: V[]) => void
  options: readonly ChoiceListOption<V>[]
  disabled?: boolean
  hideLabel?: boolean
  className?: string
}

/** The same box for a set of independent yes/no picks (native checkboxes), instead of a row of ink pills. */
export function CheckList<V extends string>({
  label,
  values,
  onChange,
  options,
  disabled,
  hideLabel = false,
  className,
}: CheckListProps<V>) {
  return (
    <fieldset className={cn("flex flex-col gap-token-2", className)} disabled={disabled}>
      <legend className={hideLabel ? "sr-only" : "mb-token-2 text-footnote font-semibold text-console-ink"}>
        {label}
      </legend>
      <div className="overflow-hidden rounded-sm border border-console-line-strong bg-console-surface">
        {options.map((option) => {
          const checked = values.includes(option.value)
          return (
            <label
              key={option.value}
              className="flex min-h-12 cursor-pointer items-center gap-token-3 border-b border-console-line px-token-3 py-token-2 last:border-b-0 has-[:focus-visible]:shadow-console-ring"
            >
              <input
                type="checkbox"
                className="h-4 w-4 shrink-0 accent-[var(--action)]"
                checked={checked}
                onChange={() =>
                  onChange(checked ? values.filter((v) => v !== option.value) : [...values, option.value])
                }
              />
              <span className="min-w-0 flex-1">
                <span className="block text-body text-console-ink">{option.label}</span>
                {option.description ? (
                  <span className="block text-caption text-console-ink-3">{option.description}</span>
                ) : null}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
