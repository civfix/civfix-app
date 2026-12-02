import { useCallback, useEffect, useState } from "react"
import { create } from "zustand"
import type { View } from "../nav"

/** Identifies one mounted TabBar, so only the bar that published a height can take it back. */
export type TabBarHeightOwner = symbol

export interface TabBarState {
  tabBarHeight: number
  tabBarHeightOwner: TabBarHeightOwner | null
  setTabBarHeight: (height: number, owner: TabBarHeightOwner) => void
  releaseTabBarHeight: (owner: TabBarHeightOwner) => void
  lastNonSearchView: View
  noteView: (view: View) => void
}

export const useTabBarStore = create<TabBarState>((set) => ({
  tabBarHeight: 0,
  tabBarHeightOwner: null,
  setTabBarHeight: (height, owner) =>
    set({ tabBarHeight: Math.max(0, Math.round(height)), tabBarHeightOwner: owner }),
  // A remounting bar lays out before the old instance's cleanup runs; clearing unconditionally there would
  // zero the new bar's height, and it never lays out again to republish it.
  releaseTabBarHeight: (owner) =>
    set((s) =>
      s.tabBarHeightOwner === owner ? { tabBarHeight: 0, tabBarHeightOwner: null } : s,
    ),
  lastNonSearchView: "home",
  noteView: (view) =>
    set((s) =>
      view === "search" || s.lastNonSearchView === view ? s : { lastNonSearchView: view },
    ),
}))

/** A TabBar's `onLayout` height publisher, released when that bar unmounts. */
export function useTabBarHeightPublisher(): (height: number) => void {
  const [owner] = useState<TabBarHeightOwner>(() => Symbol("tab-bar"))
  useEffect(() => () => useTabBarStore.getState().releaseTabBarHeight(owner), [owner])
  return useCallback(
    (height: number) => useTabBarStore.getState().setTabBarHeight(height, owner),
    [owner],
  )
}
