import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return makeI18nMock()
})

import { DateTimeField } from "./date-time-field"
import { Field } from "./field"

afterEach(() => {
  cleanup()
})

function Harness({ initial, onChange }: { initial: string; onChange: (value: string) => void }) {
  const [value, setValue] = useState(initial)
  return (
    <Field label="Opens" htmlFor="opens">
      <DateTimeField
        id="opens"
        value={value}
        onChange={(next) => {
          setValue(next)
          onChange(next)
        }}
      />
    </Field>
  )
}

describe("DateTimeField", () => {
  it("shows the stored wall clock the app's way instead of the browser's mask", () => {
    render(<Harness initial="2025-03-09T02:30" onChange={() => {}} />)
    // A US spring-forward clock that has no instant there: the field still shows it exactly as typed.
    expect(screen.getByText("Sun, Mar 9, 2025, 2:30 AM")).toBeTruthy()
    const input = screen.getByLabelText(/Opens/) as HTMLInputElement
    expect(input.type).toBe("datetime-local")
    expect(input.value).toBe("2025-03-09T02:30")
    expect(input.className).toContain("opacity-0")
  })

  it("shows the placeholder while empty and hands the picked value up unchanged", () => {
    const onChange = vi.fn<(value: string) => void>()
    render(<Harness initial="" onChange={onChange} />)
    expect(screen.getByText("placeholder.pick_date_time")).toBeTruthy()

    const thisYear = new Date().getFullYear()
    fireEvent.change(screen.getByLabelText(/Opens/), { target: { value: `${thisYear}-10-25T20:33` } })
    expect(onChange).toHaveBeenCalledWith(`${thisYear}-10-25T20:33`)
    const expected = new Date(Date.UTC(thisYear, 9, 25, 20, 33)).toLocaleString("en", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    })
    expect(screen.getByText(expected)).toBeTruthy()
    expect(screen.queryByText("placeholder.pick_date_time")).toBeNull()
  })

  it("opens the browser's picker from a click and from Enter", () => {
    render(<Harness initial="" onChange={() => {}} />)
    const input = screen.getByLabelText(/Opens/) as HTMLInputElement
    const showPicker = vi.fn()
    Object.defineProperty(input, "showPicker", { value: showPicker })
    fireEvent.click(input)
    fireEvent.keyDown(input, { key: "Enter" })
    fireEvent.keyDown(input, { key: "Tab" })
    expect(showPicker).toHaveBeenCalledTimes(2)
  })
})
