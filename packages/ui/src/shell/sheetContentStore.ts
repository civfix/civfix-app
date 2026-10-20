import { create } from "zustand"

/**
 * The natural height of a short sheet body that asks to be sized to its content (the dropped-pin menu), so
 * the compact sheet can open at that height instead of its fixed half-screen detent and leave the rest of
 * the map visible. Zero means "use the standard detents".
 */
export interface SheetContentState {
  height: number
  setHeight: (height: number) => void
}

export const useSheetContentHeight = create<SheetContentState>((set) => ({
  height: 0,
  setHeight: (height) => set({ height: Math.max(0, Math.round(height)) }),
}))
