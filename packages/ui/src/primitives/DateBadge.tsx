import React from "react"
import { StyleSheet, View } from "react-native"
import { isValidTimeZone, safeDateFormat, wallClockInZone } from "@civfix/contract/datetime"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { useLocale } from "../i18n"
import { LIST_LEADING } from "./ListRow"

const MONTH_OPTIONS: Intl.DateTimeFormatOptions = { month: "short" }

/** Sentence case: the month is a label, not a shout, whatever casing the formatter produced. */
function sentenceCase(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toLocaleUpperCase() + text.slice(1).toLocaleLowerCase()
}

function dateParts(iso: string, locale: string, timeZone: string | undefined): { month: string; day: string } {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return { month: "--", day: "--" }
  const zone = timeZone !== undefined && isValidTimeZone(timeZone) ? timeZone : undefined
  const month = safeDateFormat(iso, locale, MONTH_OPTIONS, zone)
  const day = zone === undefined ? d.getDate() : wallClockInZone(d.getTime(), zone).day
  return { month, day: String(day) }
}

export interface DateMarkProps {
  month: string
  day: string
}

/**
 * The one date mark for an event, in every row, card and preview: 40pt square, month over day, no tint.
 * The leading slot of a list row is 40, so the mark and a report photo or avatar share one column.
 */
export function DateMark({ month, day }: DateMarkProps) {
  const styles = useStyles()
  return (
    <View style={styles.mark}>
      <Text variant="captionStrong" numberOfLines={1}>
        {sentenceCase(month)}
      </Text>
      <Text variant="headline" numberOfLines={1} numeric style={styles.day}>
        {day}
      </Text>
    </View>
  )
}

export function DateBadge({ iso, timeZone }: { iso: string; timeZone?: string }) {
  const { locale } = useLocale()
  const { month, day } = dateParts(iso, locale, timeZone)
  return <DateMark month={month} day={day} />
}

export function DateTile({ day, month }: { day: string; month: string }) {
  return <DateMark month={month} day={day} />
}

const useStyles = makeThemedStyles((t) => ({
  mark: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.outline,
  },
  day: {
    marginTop: -t.space.hair,
  },
}))
