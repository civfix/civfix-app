import React, { useCallback, useMemo, useRef, useState } from "react"
import { useTheme } from "../theme"
import { iconMap } from "../typography"
import { DateTimeFieldRow, fieldRowChrome } from "./DateTimeFieldRow"
import { InlineDateTimePickerLayout } from "./InlineDateTimePicker.shared"
import {
  TIME_PICKER_MINUTE_INTERVAL,
  type DateFieldRowProps,
  type InlineDateTimePickerProps,
  type TimeFieldRowProps,
} from "./InlineDateTimePicker.types"
import { timeCarrier } from "./calendarModel"

function pad(value: number): string {
  return String(value).padStart(2, "0")
}

function dateInputValue(date: Date | null | undefined): string {
  if (!date) return ""
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function timeInputValue(time: Date | null | undefined): string {
  if (!time) return ""
  return `${pad(time.getHours())}:${pad(time.getMinutes())}`
}

function parseDateInput(raw: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  if (match === null) return null
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

function parseTimeInput(raw: string): { hours: number; minutes: number } | null {
  const match = /^(\d{2}):(\d{2})/.exec(raw)
  if (match === null) return null
  return { hours: Number(match[1]), minutes: Number(match[2]) }
}

// iOS Safari zooms the page into a focused input whose font is below 16px, an invisible one included.
const IOS_NO_ZOOM_FONT_SIZE = 16

function useNativeInputStyle(): React.CSSProperties {
  const th = useTheme()
  return useMemo(
    () => ({
      position: "absolute",
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      margin: 0,
      padding: 0,
      border: "none",
      opacity: 0,
      // Clicks fall through to the row, whose press opens the picker; the input itself stays reachable by
      // Tab and by a screen reader, which is how the field keeps keyboard and assistive access.
      pointerEvents: "none",
      colorScheme: th.scheme,
      fontSize: IOS_NO_ZOOM_FONT_SIZE,
    }),
    [th],
  )
}

function useNativeInput() {
  const ref = useRef<HTMLInputElement | null>(null)
  const [focused, setFocused] = useState(false)
  const focusHandlers = useMemo(
    () => ({ onFocus: () => setFocused(true), onBlur: () => setFocused(false) }),
    [],
  )
  const showPicker = useCallback(() => {
    const input = ref.current
    if (input === null) return
    try {
      input.showPicker?.()
    } catch {
      // showPicker throws without user activation and inside cross-origin frames. Focus has already
      // landed on the input, which still opens from the keyboard or a direct click.
    }
  }, [])
  const open = useCallback(() => {
    ref.current?.focus()
    showPicker()
  }, [showPicker])
  // The input is invisible, so its segments can't be edited by sight: Enter or Space opens the picker
  // instead, the same as a press on the row.
  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Enter" && event.key !== " ") return
      event.preventDefault()
      showPicker()
    },
    [showPicker],
  )
  return { ref, open, focused, focusHandlers, onKeyDown }
}

export function DateFieldRow(props: DateFieldRowProps) {
  const { value, accessibilityLabel, onChange, minDate } = props
  const style = useNativeInputStyle()
  const { ref, open, focused, focusHandlers, onKeyDown } = useNativeInput()

  return (
    <DateTimeFieldRow
      icon={iconMap.Calendar}
      {...fieldRowChrome(props)}
      focused={focused}
      onPress={open}
      nativeControl={
        <input
          ref={ref}
          type="date"
          {...focusHandlers}
          onKeyDown={onKeyDown}
          value={dateInputValue(value)}
          min={dateInputValue(minDate)}
          aria-label={accessibilityLabel}
          style={style}
          onChange={(event) => {
            const parsed = parseDateInput(event.target.value)
            if (parsed === null) return
            onChange(new Date(parsed.year, parsed.month - 1, parsed.day, 12, 0, 0, 0))
          }}
        />
      }
    />
  )
}

export function TimeFieldRow(props: TimeFieldRowProps) {
  const { value, accessibilityLabel, onChange, day, minTime, maxTime, minuteInterval } = props
  const style = useNativeInputStyle()
  const { ref, open, focused, focusHandlers, onKeyDown } = useNativeInput()

  return (
    <DateTimeFieldRow
      icon={iconMap.Clock}
      {...fieldRowChrome(props)}
      focused={focused}
      onPress={open}
      nativeControl={
        <input
          ref={ref}
          type="time"
          {...focusHandlers}
          onKeyDown={onKeyDown}
          step={(minuteInterval ?? TIME_PICKER_MINUTE_INTERVAL) * 60}
          value={timeInputValue(value)}
          min={timeInputValue(minTime)}
          max={timeInputValue(maxTime)}
          aria-label={accessibilityLabel}
          style={style}
          onChange={(event) => {
            const parsed = parseTimeInput(event.target.value)
            if (parsed === null) return
            onChange(timeCarrier(day ?? value ?? new Date(), parsed.hours, parsed.minutes))
          }}
        />
      }
    />
  )
}

export function InlineDateTimePicker(props: InlineDateTimePickerProps) {
  return <InlineDateTimePickerLayout {...props} DateRow={DateFieldRow} TimeRow={TimeFieldRow} />
}
