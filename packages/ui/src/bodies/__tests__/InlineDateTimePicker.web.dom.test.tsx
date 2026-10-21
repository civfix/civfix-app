import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import type * as ReactNative from "react-native"
import { DateFieldRow, InlineDateTimePicker, TimeFieldRow } from "../InlineDateTimePicker.web"

// The icon set pulls in native-only modules; the rows only need Text and a glyph slot.
vi.mock("../../typography", async () => {
  const { Text } = await vi.importActual<typeof ReactNative>("react-native")
  return { Text, Icon: () => null, iconMap: { Calendar: "Calendar", Clock: "Clock" } }
})
// The form parts module pulls the whole primitives barrel; the row only needs the control height.
vi.mock("../eventFormParts", () => ({ FORM_CONTROL_HEIGHT: 48 }))
vi.mock("../../i18n", () => ({ useT: () => ({ t: (key: string) => key }), useLocale: () => ({ locale: "en" }) }))

describe("the web date and time rows", () => {
  it("show the formatted date and keep the browser's field as the labelled, invisible picker", () => {
    const onChange = vi.fn<(next: Date) => void>()
    render(
      <DateFieldRow
        value={new Date(2026, 9, 25, 12)}
        displayValue="Sun, Oct 25"
        placeholder={false}
        accessibilityLabel="Date: Sun, Oct 25"
        onChange={onChange}
      />,
    )
    expect(screen.getByText("Sun, Oct 25")).toBeTruthy()
    const input = screen.getByLabelText("Date: Sun, Oct 25") as HTMLInputElement
    expect(input.type).toBe("date")
    expect(input.value).toBe("2026-10-25")
    expect(input.style.opacity).toBe("0")

    fireEvent.change(input, { target: { value: "2026-11-01" } })
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 10, 1, 12, 0, 0, 0))
  })

  it("shows the placeholder while no time is picked and reports the picked clock", () => {
    const onChange = vi.fn<(next: Date) => void>()
    render(
      <TimeFieldRow
        value={null}
        displayValue="Pick a time"
        placeholder
        accessibilityLabel="Time: Pick a time"
        onChange={onChange}
        day={new Date(2026, 9, 25, 12)}
      />,
    )
    expect(screen.getByText("Pick a time")).toBeTruthy()
    const input = screen.getByLabelText("Time: Pick a time") as HTMLInputElement
    expect(input.value).toBe("")

    fireEvent.change(input, { target: { value: "20:35" } })
    const picked = onChange.mock.calls[0]?.[0]
    expect([picked?.getHours(), picked?.getMinutes()]).toEqual([20, 35])
  })

  it("opens the picker from Enter, since the invisible field can't be edited by sight", () => {
    render(
      <DateFieldRow
        value={null}
        displayValue="Pick a date"
        placeholder
        accessibilityLabel="Date: Pick a date"
        onChange={() => {}}
      />,
    )
    const input = screen.getByLabelText("Date: Pick a date") as HTMLInputElement
    const showPicker = vi.fn()
    Object.defineProperty(input, "showPicker", { value: showPicker })
    fireEvent.keyDown(input, { key: "Enter" })
    expect(showPicker).toHaveBeenCalledTimes(1)
  })

  it("says the picked day the app's way, with the year only outside the current one", () => {
    const thisYear = new Date().getFullYear()
    const renderPicker = (date: Date) =>
      render(
        <InlineDateTimePicker
          date={date}
          time={new Date(date.getFullYear(), date.getMonth(), date.getDate(), 20, 33)}
          timeZone="UTC"
          onDateChange={() => {}}
          onTimeChange={() => {}}
        />,
      )
    const near = new Date(thisYear, 11, 31, 12)
    renderPicker(near)
    expect(screen.getByText(near.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" }))).toBeTruthy()
    expect(screen.getByText("8:33 PM")).toBeTruthy()

    const far = new Date(thisYear + 1, 0, 2, 12)
    renderPicker(far)
    expect(screen.getByText(`${far.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })}, ${thisYear + 1}`)).toBeTruthy()
  })
})
