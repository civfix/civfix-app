import type { DetailEntry, View } from "@civfix/ui"

export type AndroidBackAction =
  | "close-layers"
  | "close-preview"
  | "pop-detail"
  | "leave-report"
  | "system"

export interface AndroidBackInput {
  layersOpen: boolean
  previewOpen: boolean
  active: DetailEntry | null
  view: View
}

export function androidBackPlan({
  layersOpen,
  previewOpen,
  active,
  view,
}: AndroidBackInput): AndroidBackAction {
  if (layersOpen) return "close-layers"
  if (previewOpen) return "close-preview"
  if (active !== null) return "pop-detail"
  if (view === "report") return "leave-report"
  return "system"
}
