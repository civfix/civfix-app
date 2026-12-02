import { create } from "zustand"
import type { ReportPinDTO } from "@civfix/contract"
import type { LayoutMode, NavState } from "../nav"

/**
 * The report a compact-map tap selected. The tap previews in place instead of replacing the map with a
 * page, so a person can move between reports without losing the map; opening the full detail is the
 * second tap. It carries the marker's own payload: the preview renders from what the map already fetched.
 */
export type MapPreview = { kind: "report"; pin: ReportPinDTO }

export interface MapPreviewState {
  preview: MapPreview | null
  show: (preview: MapPreview) => void
  clear: () => void
}

export const useMapPreview = create<MapPreviewState>((set) => ({
  preview: null,
  show: (preview) => set({ preview }),
  clear: () => set({ preview: null }),
}))

export function previewedPinId(preview: MapPreview | null): string | null {
  return preview?.pin.id ?? null
}

export type MapPinTapAction = "preview" | "open"

/**
 * Only the compact map previews: the expanded layout opens the detail in a side card that already leaves
 * the map in view. A detail already stacked (a sheet such as the drop-pin menu over the map) keeps the
 * lateral open, so a preview never stacks on top of a sheet.
 */
export function mapPinTapAction(mode: LayoutMode, stackDepth: number): MapPinTapAction {
  return mode === "compact" && stackDepth === 0 ? "preview" : "open"
}

/**
 * The preview follows the host's current pins: a refetch hands back a fresh object for the same report
 * (status or title may have moved), and a pin that left the set (filtered out, out of the fetched region)
 * takes its preview with it. Returns the same object when nothing changed.
 */
export function reconcileMapPreview(
  preview: MapPreview | null,
  pins: readonly ReportPinDTO[],
): MapPreview | null {
  if (!preview) return null
  const current = pins.find((pin) => pin.id === preview.pin.id)
  if (!current) return null
  return current === preview.pin ? preview : { kind: "report", pin: current }
}

/** Opening any detail or switching views covers the map, so the preview of what was under it goes. */
export function navHidesMapPreview(
  next: Pick<NavState, "view" | "stack">,
  prev: Pick<NavState, "view" | "stack">,
): boolean {
  return next.view !== prev.view || (next.stack !== prev.stack && next.stack.length > 0)
}

export type MapPreviewOpener = (pin: ReportPinDTO) => void

let openPreviewedPin: MapPreviewOpener | null = null

/**
 * Each host registers its own pin-open path (web picks push or openDetail by layout, mobile also flies the
 * camera), so opening from the card is exactly the tap it stands in for.
 */
export function setMapPreviewOpener(opener: MapPreviewOpener | null): void {
  openPreviewedPin = opener
}

export function openMapPreview(): void {
  const { preview, clear } = useMapPreview.getState()
  if (!preview) return
  clear()
  openPreviewedPin?.(preview.pin)
}
