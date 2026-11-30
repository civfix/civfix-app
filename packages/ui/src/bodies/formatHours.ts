/**
 * The one volunteer-hours formatter, so the leaderboard, the Discovery preview, the profile hours
 * surfaces and the per-attendee hours editor all print the same digits: rounded to one decimal ("2.46" ->
 * "2.5"). Rounding happens BEFORE `toFixed` so the tenth rounds half-up instead of
 * through `toFixed`'s binary floating-point rounding (`(1.005).toFixed(2)` is the classic counter-example).
 *
 * Two functions, because the jobs pull in opposite directions. `formatHours` always uses a period:
 * `seedHoursDrafts` feeds it back into a `TextInput` that `parseHoursDraft` must be able to `Number()`.
 * `formatHoursDisplay` is read-only and uses the locale's separator (es and de write a comma, "2,5 Std.").
 *
 * The separator comes from a two-entry map rather than `Intl.NumberFormat` on purpose: Hermes' Intl
 * surface varies by RN/ICU build, and the map keeps the output identical under vitest, web and native.
 * No grouping separator is added ("1234.5" becomes "1234,5", never "1.234,5") so the digits match what
 * the leaderboard and the certificate print.
 */
import type { SupportedLocale } from "@civfix/contract"

const DECIMAL_COMMA_LOCALES: readonly string[] = ["es", "de"]

export function formatHours(hours: number): string {
  return (Math.round(hours * 10) / 10).toFixed(1)
}

/**
 * The same number for reading: a whole number drops its ".0" ("3 hours", not machine-looking "3.0 hours")
 * and the rest is written the way the ACTIVE locale writes it. Use this everywhere hours are
 * rendered for reading (totals, chips, ledger rows, certificates, a11y labels) and keep `formatHours` for the
 * editor seed, which must stay `Number()`-parseable.
 */
export function formatHoursDisplay(hours: number, locale?: SupportedLocale | string): string {
  return localeDigits(formatHours(hours).replace(/\.0$/, ""), locale)
}

/**
 * One decimal always, in the locale's writing: for a ranked column, where "3.0 / 3.0 / 2.5" line up and
 * "3 / 3 / 2.5" do not (main's leaderboard).
 */
export function formatHoursColumn(hours: number, locale?: SupportedLocale | string): string {
  return localeDigits(formatHours(hours), locale)
}

function localeDigits(digits: string, locale?: SupportedLocale | string): string {
  return locale && DECIMAL_COMMA_LOCALES.includes(locale) ? digits.replace(".", ",") : digits
}
