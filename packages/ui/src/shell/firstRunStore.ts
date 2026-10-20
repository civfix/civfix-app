import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { persistentStorage } from "../storage/persistentStorage"
import { FIRST_RUN_STORAGE_ID } from "../storage/storageIds"

export interface FirstRunState {
  mapHintSeen: boolean
  dismissMapHint: () => void
}

/** Device-scoped, not account-scoped: the hint teaches the map, which works the same signed in or out. */
export const useFirstRunStore = create<FirstRunState>()(
  persist(
    (set) => ({
      mapHintSeen: false,
      dismissMapHint: () => set({ mapHintSeen: true }),
    }),
    {
      name: "civfix.first-run",
      version: 1,
      storage: createJSONStorage(() => persistentStorage(FIRST_RUN_STORAGE_ID)),
      partialize: (state) => ({ mapHintSeen: state.mapHintSeen }),
    },
  ),
)
