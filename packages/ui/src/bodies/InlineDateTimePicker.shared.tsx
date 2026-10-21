import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { useT, useLocale } from "../i18n"
import { endsNextDay, nowClockInZone, sameDay, todayInZone } from "./calendarModel"
import {
  TIME_PICKER_MINUTE_INTERVAL,
  type DateFieldRowProps,
  type InlineDateTimePickerProps,
  type TimeFieldRowProps,
} from "./InlineDateTimePicker.types"

export interface InlineDateTimePickerLayoutProps extends InlineDateTimePickerProps {
  DateRow: React.ComponentType<DateFieldRowProps>
  TimeRow: React.ComponentType<TimeFieldRowProps>
}

export function InlineDateTimePickerLayout({
  date,
  time,
  endTime = null,
  timeZone,
  minDate,
  onDateChange,
  onTimeChange,
  onEndTimeChange,
  errors,
  DateRow,
  TimeRow,
}: InlineDateTimePickerLayoutProps) {
  const styles = useStyles()
  const { t } = useT("common-datetime")
  const { t: tForm } = useT("event-form")
  const { locale } = useLocale()

  const today = todayInZone(timeZone)
  // The app's day format ("Sun, Oct 25"), the year only outside the current one (DECISIONS "Absolute time
  // stamps"); both Dates are form carriers, so their calendar fields already read in the event's zone.
  const dateValue = date
    ? date.toLocaleDateString(locale, {
        weekday: "short",
        month: "short",
        day: "numeric",
        ...(date.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }),
      })
    : null
  const timeValue = time
    ? time.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })
    : null
  const endClock = endTime
    ? endTime.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })
    : null

  const rollsOver = time != null && endTime != null && endsNextDay(time, endTime)
  const dateText = dateValue ?? t("placeholder.pick_date")
  const timeText = timeValue ?? t("placeholder.pick_time")
  const endText = endClock === null ? t("placeholder.pick_end_time") : endClock

  const earliestDate = minDate ?? today
  const startFloor = date !== null && sameDay(date, today) ? nowClockInZone(timeZone) : null

  // Date on its own line, then start and end side by side: the end already follows the start (+2 h), so a
  // row of duration chips was a second way to set one value.
  return (
    <View style={styles.stack}>
      <View style={styles.field}>
        <Text variant="footnoteStrong" style={styles.label}>{tForm("field.date")}</Text>
        <DateRow
          value={date}
          displayValue={dateText}
          placeholder={dateValue === null}
          accessibilityLabel={t("a11y.date_field", { value: dateText })}
          onChange={onDateChange}
          minDate={earliestDate}
          error={errors?.date ?? null}
        />
      </View>

      <View style={styles.pair}>
        <View style={[styles.field, styles.half]}>
          <Text variant="footnoteStrong" style={styles.label}>{tForm("field.startTime")}</Text>
          <TimeRow
            value={time}
            displayValue={timeText}
            placeholder={timeValue === null}
            accessibilityLabel={t("a11y.time_field", { value: timeText })}
            onChange={onTimeChange}
            day={date}
            minTime={startFloor}
            minuteInterval={TIME_PICKER_MINUTE_INTERVAL}
            error={errors?.time ?? null}
          />
        </View>

        {onEndTimeChange ? (
          <View style={[styles.field, styles.half]}>
            <Text variant="footnoteStrong" style={styles.label}>{tForm("field.endTime")}</Text>
            <TimeRow
              value={endTime}
              displayValue={endText}
              placeholder={endClock === null}
              accessibilityLabel={t("a11y.end_time_field", { value: endText })}
              onChange={onEndTimeChange}
              day={date}
              minuteInterval={TIME_PICKER_MINUTE_INTERVAL}
              error={errors?.endTime ?? null}
            />
          </View>
        ) : null}
      </View>
      {rollsOver ? (
        <Text variant="footnote" style={styles.label}>{tForm("field.endsNextDay")}</Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  stack: {
    gap: t.space["4"],
  },
  pair: {
    flexDirection: "row",
    gap: t.space["3"],
  },
  field: {
    gap: t.space["2"],
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    color: t.colors.text2,
  },
}))
