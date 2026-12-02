/**
 * The host-side lifecycle of the compact map's preview: it follows the host's pins, and goes when the
 * layout leaves compact, when the nav covers the map, and when the map unmounts.
 */
import { act, renderHook } from "@testing-library/react"
import type { ReportPinDTO } from "@civfix/contract"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { LayoutMode } from "../../nav"
import { useNavStore } from "../../nav"
import { useMapPreview } from "../mapPreviewStore"
import { useMapPreviewSync } from "../useMapPreviewSync"

const layout = vi.hoisted((): { mode: LayoutMode } => ({ mode: "compact" }))
vi.mock("../../theme/useLayoutMode", () => ({ useLayoutMode: () => layout.mode }))

function pin(id: string, title = "Burst main"): ReportPinDTO {
  return {
    id,
    lat: 34.05,
    lng: -118.25,
    category: "water",
    status: "published",
    title,
    confirmCount: 0,
    fixedCount: 0,
  }
}

function mount(pins: readonly ReportPinDTO[]) {
  return renderHook(({ current }) => useMapPreviewSync(current), {
    initialProps: { current: pins },
  })
}

beforeEach(() => {
  layout.mode = "compact"
  useMapPreview.setState(useMapPreview.getInitialState())
  useNavStore.setState(useNavStore.getInitialState())
})

describe("useMapPreviewSync", () => {
  it("re-selects a refetched pin and clears once the pin leaves the set", () => {
    const first = pin("a", "Old")
    const view = mount([first])
    act(() => useMapPreview.getState().show({ kind: "report", pin: first }))
    expect(view.result.current?.pin).toBe(first)

    const refetched = pin("a", "New")
    view.rerender({ current: [refetched] })
    expect(useMapPreview.getState().preview?.pin).toBe(refetched)

    view.rerender({ current: [pin("b")] })
    expect(useMapPreview.getState().preview).toBeNull()
  })

  it("clears when a detail opens or the view changes", () => {
    const shown = pin("a")
    mount([shown])
    act(() => useMapPreview.getState().show({ kind: "report", pin: shown }))
    act(() => useNavStore.getState().openDetail({ kind: "cluster", reports: [shown] }))
    expect(useMapPreview.getState().preview).toBeNull()

    act(() => useNavStore.setState(useNavStore.getInitialState()))
    act(() => useMapPreview.getState().show({ kind: "report", pin: shown }))
    act(() => useNavStore.getState().selectView("events"))
    expect(useMapPreview.getState().preview).toBeNull()
  })

  it("keeps the preview through a nav update that leaves the map uncovered", () => {
    const shown = pin("a")
    mount([shown])
    act(() => useMapPreview.getState().show({ kind: "report", pin: shown }))
    act(() => useNavStore.getState().setSnap(0))
    expect(useMapPreview.getState().preview).not.toBeNull()
  })

  it("clears when the layout leaves compact", () => {
    const shown = pin("a")
    const view = mount([shown])
    act(() => useMapPreview.getState().show({ kind: "report", pin: shown }))
    layout.mode = "expanded"
    view.rerender({ current: [shown] })
    expect(useMapPreview.getState().preview).toBeNull()
  })

  it("clears when the map unmounts", () => {
    const shown = pin("a")
    const view = mount([shown])
    act(() => useMapPreview.getState().show({ kind: "report", pin: shown }))
    view.unmount()
    expect(useMapPreview.getState().preview).toBeNull()
  })
})
