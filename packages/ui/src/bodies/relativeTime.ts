import {
  relativeAgo,
  EDIT_WINDOW_HOURS,
  MS_PER_HOUR,
  type RelativeUnitLabels,
} from "@civfix/contract"

export interface ListTimeAgoOptions {
  justNow?: string
  units?: Partial<RelativeUnitLabels>
  locale?: string
}

export function listTimeAgo(iso: string, opts: ListTimeAgoOptions = {}): string {
  return relativeAgo(iso, undefined, {
    ...(opts.justNow ? { justNow: opts.justNow } : null),
    ...(opts.units ? { units: opts.units } : null),
    absoluteFallback: (d) => d.toLocaleDateString(opts.locale, { month: "short", day: "numeric" }),
  })
}

export function distanceLabel(dist: number | null | undefined, locale = "en"): string {
  if (dist == null || Number.isNaN(dist)) return ""
  const digits = dist < 10 ? 1 : 0
  const value = dist.toLocaleString(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  })
  return `${value} mi`
}

const CLOCK_TIME: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }
const DAY_THIS_YEAR: Intl.DateTimeFormatOptions = {
  weekday: "short",
  month: "short",
  day: "numeric",
}
const DAY_OTHER_YEAR: Intl.DateTimeFormatOptions = { ...DAY_THIS_YEAR, year: "numeric" }

const formatters = new Map<string, Intl.DateTimeFormat>()

/**
 * A formatter freezes the device zone it was built in, and the zone can change while the app runs. Keying
 * by the instant's UTC offset keeps the cache right: a formatter reused across zones only ever sees
 * instants at the offset it was keyed for, where both zones read the same wall clock.
 */
function cachedFormat(
  d: Date,
  locale: string | undefined,
  name: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const key = `${locale ?? "*"}|${name}|${d.getTimezoneOffset()}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options)
    formatters.set(key, formatter)
  }
  return formatter.format(d)
}

export function clockTime(iso: string, locale?: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return cachedFormat(d, locale, "clock", CLOCK_TIME)
}

export function focalTimestamp(iso: string, locale?: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const date = d.toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })
  return `${clockTime(iso, locale)} · ${date}`
}

function dayKeyOf(d: Date): string {
  const month = `${d.getMonth() + 1}`.padStart(2, "0")
  const day = `${d.getDate()}`.padStart(2, "0")
  return `${d.getFullYear()}-${month}-${day}`
}

export function dayKey(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return dayKeyOf(d)
}

export function todayKey(now: Date = new Date()): string {
  return dayKeyOf(now)
}

function shiftDayKey(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number)
  if (year === undefined || month === undefined || day === undefined) return ""
  return dayKeyOf(new Date(year, month - 1, day + days))
}

export interface DayLabelOptions {
  today?: string
  yesterday?: string
  locale?: string
  now?: string
}

export function dayLabel(iso: string, opts: DayLabelOptions = {}): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const reference = opts.now || todayKey()
  const key = dayKeyOf(d)
  if (key === reference) return opts.today ?? "Today"
  if (key === shiftDayKey(reference, -1)) return opts.yesterday ?? "Yesterday"
  return key.slice(0, 4) === reference.slice(0, 4)
    ? cachedFormat(d, opts.locale, "day", DAY_THIS_YEAR)
    : cachedFormat(d, opts.locale, "day-year", DAY_OTHER_YEAR)
}

export function withinEditWindow(createdAt: string, now: Date = new Date()): boolean {
  const t = new Date(createdAt).getTime()
  if (Number.isNaN(t)) return false
  return now.getTime() - t < EDIT_WINDOW_HOURS * MS_PER_HOUR
}
