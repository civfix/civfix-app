import React from "react"
import { StyleSheet, View } from "react-native"
import { isValidTimeZone, safeDateFormat, wallClockInZone } from "@civfix/contract/datetime"
import { makeThemedStyles } from "../theme"
import { colorSchemes } from "../theme/schemes"
import { Text } from "../typography"
import { useLocale } from "../i18n"

const MONTH_OPTIONS: Intl.DateTimeFormatOptions = { month: "short" }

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
 * The one date mark for an event, in every card, row, embed and preview: main's warm tile (the sun wash with
 * its deeper sun month), the day large and bold over the month in capitals. It is the list's most repeated
 * lively mark, so it keeps main's colour, size and weight rather than a calmer outline.
 */
export function DateMark({ month, day }: DateMarkProps) {
  const styles = useStyles()
  return (
    <View style={styles.mark}>
      <Text variant="title2" numberOfLines={1} numeric style={styles.day}>
        {day}
      </Text>
      <Text variant="captionStrong" numberOfLines={1} style={styles.month}>
        {month.toLocaleUpperCase()}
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
    width: t.space["12"],
    flexShrink: 0,
    alignSelf: "flex-start",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: t.space["2"],
    borderRadius: t.radius.md,
    backgroundColor: colorSchemes[t.scheme].sun["50"],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colorSchemes[t.scheme].sun["100"],
  },
  day: {
    color: t.colors.text,
  },
  month: {
    color: colorSchemes[t.scheme].sun["700"],
  },
}))
