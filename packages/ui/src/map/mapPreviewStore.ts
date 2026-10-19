import { create } from "zustand"
import type { CleanupDTO, ReportPinDTO } from "@civfix/contract"

/**
 * The pin a compact-map tap selected. A tap previews in place instead of replacing the map with a page,
 * so a person can scan several pins without losing the map; opening the full detail is the second tap.
 * It carries the marker's own payload: the preview renders from what the map already fetched.
 */
export type MapPreview = { kind: "report"; pin: ReportPinDTO } | { kind: "event"; event: CleanupDTO }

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
  return preview?.kind === "report" ? preview.pin.id : null
}

export function previewedEventId(preview: MapPreview | null): string | null {
  return preview?.kind === "event" ? preview.event.id : null
}
