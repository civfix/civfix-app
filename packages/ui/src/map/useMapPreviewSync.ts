import { useEffect } from "react"
import type { ReportPinDTO } from "@civfix/contract"
import { useLayoutMode } from "../theme"
import { useNavStore } from "../nav"
import {
  navHidesMapPreview,
  reconcileMapPreview,
  useMapPreview,
  type MapPreview,
} from "./mapPreviewStore"

/**
 * Keeps the home map's preview honest while the host's map is mounted: it follows the current pins, goes
 * when the layout leaves compact or the nav covers the map, and never outlives the map that showed it.
 */
export function useMapPreviewSync(pins: readonly ReportPinDTO[]): MapPreview | null {
  const preview = useMapPreview((s) => s.preview)
  const compact = useLayoutMode() === "compact"

  useEffect(() => {
    const next = reconcileMapPreview(preview, pins)
    if (next === preview) return
    const store = useMapPreview.getState()
    if (next) store.show(next)
    else store.clear()
  }, [preview, pins])

  useEffect(() => {
    if (!compact) useMapPreview.getState().clear()
  }, [compact])

  useEffect(
    () =>
      useNavStore.subscribe((next, prev) => {
        if (navHidesMapPreview(next, prev)) useMapPreview.getState().clear()
      }),
    [],
  )

  useEffect(() => () => useMapPreview.getState().clear(), [])

  return preview
}
