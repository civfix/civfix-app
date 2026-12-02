import type { ReportPinDTO } from "@civfix/contract"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { DetailEntry } from "../../nav"
import {
  mapPinTapAction,
  navHidesMapPreview,
  openMapPreview,
  previewedPinId,
  reconcileMapPreview,
  setMapPreviewOpener,
  useMapPreview,
} from "../mapPreviewStore"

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

beforeEach(() => {
  useMapPreview.setState(useMapPreview.getInitialState())
})

afterEach(() => {
  setMapPreviewOpener(null)
})

describe("mapPreviewStore", () => {
  it("starts empty, shows a report, replaces it with the next one and clears", () => {
    expect(useMapPreview.getState().preview).toBeNull()
    useMapPreview.getState().show({ kind: "report", pin: pin("a") })
    expect(previewedPinId(useMapPreview.getState().preview)).toBe("a")
    useMapPreview.getState().show({ kind: "report", pin: pin("b") })
    expect(previewedPinId(useMapPreview.getState().preview)).toBe("b")
    useMapPreview.getState().clear()
    expect(useMapPreview.getState().preview).toBeNull()
    expect(previewedPinId(null)).toBeNull()
  })
})

describe("mapPinTapAction", () => {
  it("previews on the compact map and opens on the expanded one", () => {
    expect(mapPinTapAction("compact", 0)).toBe("preview")
    expect(mapPinTapAction("expanded", 0)).toBe("open")
  })

  it("keeps the lateral open while a sheet is already stacked over the compact map", () => {
    expect(mapPinTapAction("compact", 1)).toBe("open")
    expect(mapPinTapAction("expanded", 2)).toBe("open")
  })
})

describe("reconcileMapPreview", () => {
  it("keeps the same preview while its pin object is unchanged", () => {
    const shown = { kind: "report" as const, pin: pin("a") }
    expect(reconcileMapPreview(shown, [pin("z"), shown.pin])).toBe(shown)
  })

  it("re-selects the refetched pin for the same report", () => {
    const shown = { kind: "report" as const, pin: pin("a", "Old title") }
    const fresh = pin("a", "New title")
    expect(reconcileMapPreview(shown, [fresh])).toEqual({ kind: "report", pin: fresh })
  })

  it("drops the preview once its pin is gone", () => {
    expect(reconcileMapPreview({ kind: "report", pin: pin("a") }, [pin("b")])).toBeNull()
    expect(reconcileMapPreview({ kind: "report", pin: pin("a") }, [])).toBeNull()
    expect(reconcileMapPreview(null, [pin("a")])).toBeNull()
  })
})

describe("navHidesMapPreview", () => {
  const empty: DetailEntry[] = []
  const map = { view: "map" as const, stack: empty }

  it("hides on a view change and on any detail opening over the map", () => {
    expect(navHidesMapPreview({ view: "events", stack: empty }, map)).toBe(true)
    expect(navHidesMapPreview({ view: "map", stack: [{ kind: "pin", id: "a" }] }, map)).toBe(true)
  })

  it("keeps it through an unrelated nav update and a stack popping back to the map", () => {
    expect(navHidesMapPreview(map, map)).toBe(false)
    const open = { view: "map" as const, stack: [{ kind: "pin" as const, id: "a" }] }
    expect(navHidesMapPreview({ view: "map", stack: [] }, open)).toBe(false)
  })
})

describe("openMapPreview", () => {
  it("clears the preview before running the host's opener with the previewed pin", () => {
    const shown = pin("a")
    const seen: { id: string; previewAtOpen: unknown }[] = []
    setMapPreviewOpener((opened) => {
      seen.push({ id: opened.id, previewAtOpen: useMapPreview.getState().preview })
    })
    useMapPreview.getState().show({ kind: "report", pin: shown })
    openMapPreview()
    expect(seen).toEqual([{ id: "a", previewAtOpen: null }])
    expect(useMapPreview.getState().preview).toBeNull()
  })

  it("does nothing with no preview up", () => {
    const opener = vi.fn()
    setMapPreviewOpener(opener)
    openMapPreview()
    expect(opener).not.toHaveBeenCalled()
  })

  it("still clears when no host has registered an opener", () => {
    useMapPreview.getState().show({ kind: "report", pin: pin("a") })
    openMapPreview()
    expect(useMapPreview.getState().preview).toBeNull()
  })
})
