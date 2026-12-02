import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import { useTabBarHeightPublisher, useTabBarStore } from "../tabBarStore"

beforeEach(() => {
  useTabBarStore.setState({ tabBarHeight: 0, tabBarHeightOwner: null })
})

describe("useTabBarHeightPublisher", () => {
  it("survives a remount where the new bar lays out before the old bar unmounts", () => {
    const oldBar = renderHook(() => useTabBarHeightPublisher())
    act(() => oldBar.result.current(94))
    const newBar = renderHook(() => useTabBarHeightPublisher())
    act(() => newBar.result.current(94))
    oldBar.unmount()
    expect(useTabBarStore.getState().tabBarHeight).toBe(94)
    newBar.unmount()
    expect(useTabBarStore.getState().tabBarHeight).toBe(0)
  })

  it("keeps one publisher across re-renders", () => {
    const bar = renderHook(() => useTabBarHeightPublisher())
    const first = bar.result.current
    bar.rerender()
    expect(bar.result.current).toBe(first)
  })
})
