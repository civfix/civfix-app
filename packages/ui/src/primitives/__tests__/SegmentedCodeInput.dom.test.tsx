import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import type * as ReactNative from "react-native"
import { SegmentedCodeInput } from "../SegmentedCodeInput"

// The icon set pulls in native-only modules; the cells only need Text.
vi.mock("../../typography", async () => {
  const { Text } = await vi.importActual<typeof ReactNative>("react-native")
  return { Text }
})
vi.mock("../../i18n", () => ({ useT: () => ({ t: (key: string) => key }) }))

function renderInput(value = "") {
  const onChangeText = vi.fn<(next: string) => void>()
  const onComplete = vi.fn<(code: string) => void>()
  render(<SegmentedCodeInput value={value} onChangeText={onChangeText} onComplete={onComplete} autoFocus={false} />)
  const input = screen.getByRole("textbox") as HTMLInputElement
  return { input, onChangeText, onComplete }
}

describe("SegmentedCodeInput typing and autofill", () => {
  it("reports complete only once all six digits are in, with the code it will submit", () => {
    const partial = renderInput()
    fireEvent.change(partial.input, { target: { value: "12345" } })
    expect(partial.onChangeText).toHaveBeenLastCalledWith("12345")
    expect(partial.onComplete).not.toHaveBeenCalled()

    fireEvent.change(partial.input, { target: { value: "123456" } })
    expect(partial.onComplete).toHaveBeenCalledTimes(1)
    expect(partial.onComplete).toHaveBeenCalledWith("123456")
  })

  it("takes a whole one-time-code autofill in one change", () => {
    const { input, onChangeText, onComplete } = renderInput()
    fireEvent.change(input, { target: { value: "482913" } })
    expect(onChangeText).toHaveBeenCalledWith("482913")
    expect(onComplete).toHaveBeenCalledWith("482913")
  })

  it("strips letters and the separators a pasted code carries", () => {
    const { input, onChangeText, onComplete } = renderInput()
    fireEvent.change(input, { target: { value: "12a" } })
    expect(onChangeText).toHaveBeenLastCalledWith("12")
    fireEvent.change(input, { target: { value: "482-913" } })
    expect(onChangeText).toHaveBeenLastCalledWith("482913")
    fireEvent.change(input, { target: { value: "48 29 13" } })
    expect(onChangeText).toHaveBeenLastCalledWith("482913")
    expect(onComplete).toHaveBeenCalledWith("482913")
  })

  it("ignores digits past the last cell", () => {
    const { input, onChangeText, onComplete } = renderInput()
    fireEvent.change(input, { target: { value: "12345678" } })
    expect(onChangeText).toHaveBeenLastCalledWith("123456")
    expect(onComplete).toHaveBeenLastCalledWith("123456")
  })
})
