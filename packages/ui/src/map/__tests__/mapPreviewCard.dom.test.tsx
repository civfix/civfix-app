/**
 * The compact map's report preview: the whole card opens the detail through the host's registered pin
 * path, and the close button or Escape dismisses it without opening anything.
 */
import { act, fireEvent, render, screen } from "@testing-library/react"
import type { ReportPinDTO } from "@civfix/contract"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type * as ReactNative from "react-native"
import { I18nProvider } from "../../i18n"
import { MapPreviewCard } from "../MapPreviewCard"
import { setMapPreviewOpener, useMapPreview, type MapPreview } from "../mapPreviewStore"

// The icon set pulls in native-only modules; the card's behaviour is under test, not its glyphs.
vi.mock("../../typography", async () => {
  const { Text } = await vi.importActual<typeof ReactNative>("react-native")
  return { Text, Icon: () => null, iconMap: {} }
})
vi.mock("../ReportMark", () => ({ ReportMark: () => null }))

const PIN: ReportPinDTO = {
  id: "r1",
  lat: 34.05,
  lng: -118.25,
  category: "hazard",
  status: "in_progress",
  title: "Deep pothole in the bike lane",
  addr: "Hyperion Ave",
  confirmCount: 0,
  fixedCount: 0,
}

function mount(pin: ReportPinDTO = PIN): MapPreview {
  const preview: MapPreview = { kind: "report", pin }
  act(() => useMapPreview.getState().show(preview))
  render(
    <I18nProvider locale="en" setLocale={() => undefined}>
      <MapPreviewCard preview={preview} bottom={80} />
    </I18nProvider>,
  )
  return preview
}

beforeEach(() => {
  useMapPreview.setState(useMapPreview.getInitialState())
})

afterEach(() => {
  setMapPreviewOpener(null)
})

describe("MapPreviewCard", () => {
  it("names the card by the report's title and shows its kind, status and place", () => {
    mount()
    expect(screen.getByRole("button", { name: PIN.title ?? "" })).toBeTruthy()
    expect(screen.getByText("Pavement distress")).toBeTruthy()
    expect(screen.getByText("Hyperion Ave")).toBeTruthy()
  })

  it("falls back to the kind for an untitled report", () => {
    mount({ ...PIN, title: "  " })
    expect(screen.getByRole("button", { name: "Pavement distress report" })).toBeTruthy()
  })

  it("opens through the registered opener, clearing the preview first", () => {
    const opened: { id: string; previewAtOpen: unknown }[] = []
    setMapPreviewOpener((pin) => {
      opened.push({ id: pin.id, previewAtOpen: useMapPreview.getState().preview })
    })
    mount()
    fireEvent.click(screen.getByRole("button", { name: PIN.title ?? "" }))
    expect(opened).toEqual([{ id: "r1", previewAtOpen: null }])
    expect(useMapPreview.getState().preview).toBeNull()
  })

  it("closes from its close button without opening", () => {
    const opener = vi.fn()
    setMapPreviewOpener(opener)
    mount()
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }))
    expect(useMapPreview.getState().preview).toBeNull()
    expect(opener).not.toHaveBeenCalled()
  })

  it("closes on Escape, but leaves a key another handler already spent", () => {
    mount()
    const spent = new KeyboardEvent("keydown", { key: "Escape", cancelable: true })
    spent.preventDefault()
    act(() => {
      document.dispatchEvent(spent)
    })
    expect(useMapPreview.getState().preview).not.toBeNull()
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" })
    })
    expect(useMapPreview.getState().preview).toBeNull()
  })
})
