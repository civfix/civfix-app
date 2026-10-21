import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTheme, typeScale } from "../theme"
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

const NATIVE_INPUT_CLASS = "civfix-native-datetime"

/**
 * The row's own leading glyph opens the picker (`showPicker`), so the browser's trailing calendar/clock icon
 * is hidden: one glyph per field. A pseudo-element can't be styled inline, hence one injected rule.
 */
function useHideNativePickerIcon() {
  useEffect(() => {
    if (typeof document === "undefined" || document.getElementById(NATIVE_INPUT_CLASS)) return
    const tag = document.createElement("style")
    tag.id = NATIVE_INPUT_CLASS
    tag.textContent = `.${NATIVE_INPUT_CLASS}::-webkit-calendar-picker-indicator{display:none}`
    document.head.appendChild(tag)
  }, [])
}

function useNativeInputStyle(): React.CSSProperties {
  const th = useTheme()
  return useMemo(
    () => ({
      flex: 1,
      minWidth: 0,
      outline: "none",
      appearance: "none",
      background: "transparent",
      border: "none",
      padding: 0,
      colorScheme: th.scheme,
      color: th.colors.text,
      fontFamily: typeScale.body.fontFamily,
      fontSize: typeScale.body.fontSize,
      lineHeight: `${typeScale.body.lineHeight}px`,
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
  const open = useCallback(() => {
    const input = ref.current
    if (input === null) return
    input.focus()
    try {
      input.showPicker?.()
    } catch {
      // showPicker throws without user activation and inside cross-origin frames. Focus has already
      // landed on the input, which still opens from the keyboard or a direct click.
    }
  }, [])
  return { ref, open, focused, focusHandlers }
}

export function DateFieldRow(props: DateFieldRowProps) {
  const { value, accessibilityLabel, onChange, minDate } = props
  const style = useNativeInputStyle()
  const { ref, open, focused, focusHandlers } = useNativeInput()
  useHideNativePickerIcon()

  // The row draws the focus border (the shared field's 2pt action edge); a ring on the bare input inside
  // it drew a second box around the value.
  return (
    <DateTimeFieldRow
      icon={iconMap.Calendar}
      {...fieldRowChrome(props)}
      focused={focused}
      onPress={open}
      valueSlot={
        <input
          ref={ref}
          type="date"
          className={NATIVE_INPUT_CLASS}
          {...focusHandlers}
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
  const { ref, open, focused, focusHandlers } = useNativeInput()
  useHideNativePickerIcon()

  return (
    <DateTimeFieldRow
      icon={iconMap.Clock}
      {...fieldRowChrome(props)}
      focused={focused}
      onPress={open}
      valueSlot={
        <input
          ref={ref}
          type="time"
          className={NATIVE_INPUT_CLASS}
          {...focusHandlers}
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
