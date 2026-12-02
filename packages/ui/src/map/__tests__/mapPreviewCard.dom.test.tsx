/**
 * The compact map's report preview: the whole card opens the detail through the host's registered pin
 * path, and the close button or Escape dismisses it without opening anything. Opening it is announced
 * unless it took keyboard focus, and Escape is left to any modal open above the map.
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
const announce = vi.fn()
vi.mock("../../announce", () => ({ announce: (...args: unknown[]) => announce(...args) }))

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

const LABEL = "Deep pothole in the bike lane, In progress, Pavement distress, Hyperion Ave"

function card(preview: MapPreview) {
  return (
    <I18nProvider locale="en" setLocale={() => undefined}>
      <MapPreviewCard preview={preview} bottom={80} />
    </I18nProvider>
  )
}

function mount(pin: ReportPinDTO = PIN) {
  const preview: MapPreview = { kind: "report", pin }
  act(() => useMapPreview.getState().show(preview))
  return render(card(preview))
}

beforeEach(() => {
  useMapPreview.setState(useMapPreview.getInitialState())
  announce.mockClear()
})

afterEach(() => {
  setMapPreviewOpener(null)
  vi.restoreAllMocks()
  document.body.innerHTML = ""
})

describe("MapPreviewCard", () => {
  it("labels the card with its title, status, kind and place, and shows the kind and place", () => {
    mount()
    expect(screen.getByRole("button", { name: LABEL })).toBeTruthy()
    expect(screen.getByText("Pavement distress")).toBeTruthy()
    expect(screen.getByText("Hyperion Ave")).toBeTruthy()
  })

  it("falls back to the kind for an untitled report", () => {
    mount({ ...PIN, title: "  " })
    expect(
      screen.getByRole("button", {
        name: "Pavement distress report, In progress, Pavement distress, Hyperion Ave",
      }),
    ).toBeTruthy()
  })

  it("opens through the registered opener, clearing the preview first", () => {
    const opened: { id: string; previewAtOpen: unknown }[] = []
    setMapPreviewOpener((pin) => {
      opened.push({ id: pin.id, previewAtOpen: useMapPreview.getState().preview })
    })
    mount()
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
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

  it("stands down on Escape while a modal is open over the map, leaving the key to it", () => {
    mount()
    const modal = document.createElement("div")
    modal.setAttribute("aria-modal", "true")
    document.body.appendChild(modal)
    const escape = new KeyboardEvent("keydown", { key: "Escape", cancelable: true })
    act(() => {
      document.dispatchEvent(escape)
    })
    expect(escape.defaultPrevented).toBe(false)
    expect(useMapPreview.getState().preview).not.toBeNull()
    modal.remove()
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" })
    })
    expect(useMapPreview.getState().preview).toBeNull()
  })

  it("announces the report and how to open it once per previewed pin", () => {
    const view = mount()
    expect(announce).toHaveBeenCalledTimes(1)
    expect(announce).toHaveBeenCalledWith(
      `Preview: ${LABEL}. Select the preview card to open the full details.`,
    )
    view.rerender(card({ kind: "report", pin: { ...PIN, status: "resolved" } }))
    expect(announce).toHaveBeenCalledTimes(1)
    view.rerender(card({ kind: "report", pin: { ...PIN, id: "r2" } }))
    expect(announce).toHaveBeenCalledTimes(2)
  })

  function keyboardMarker(): HTMLButtonElement {
    const marker = document.createElement("button")
    document.body.appendChild(marker)
    marker.focus()
    const matches = Element.prototype.matches
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector) {
      return selector === ":focus-visible" ? this === marker : matches.call(this, selector)
    })
    return marker
  }

  it("takes keyboard focus from the marker that opened it and hands it back when dismissed", () => {
    const marker = keyboardMarker()
    const view = mount()
    expect(document.activeElement).toBe(screen.getByRole("button", { name: LABEL }))
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }))
    view.unmount()
    expect(document.activeElement).toBe(marker)
  })

  it("does not announce a card it handed keyboard focus to, since the focus reads it", () => {
    keyboardMarker()
    mount()
    expect(announce).not.toHaveBeenCalled()
  })

  it("leaves focus to the opened report instead of pulling it back to the map", () => {
    const marker = keyboardMarker()
    setMapPreviewOpener(() => undefined)
    const view = mount()
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    view.unmount()
    expect(document.activeElement).not.toBe(marker)
  })

  it("leaves focus where a pointer tap put it", () => {
    const marker = document.createElement("button")
    document.body.appendChild(marker)
    marker.focus()
    mount()
    expect(document.activeElement).toBe(marker)
  })
})
