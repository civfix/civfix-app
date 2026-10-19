import { describe, expect, it } from "vitest"
import { isGroupedPage } from "../bodyRoutes"

describe("page ground", () => {
  it("puts every settings-shaped page on the grouped ground so its header matches the sections", () => {
    for (const kind of ["settings", "settings-account", "settings-privacy", "notification-prefs", "language-settings", "appearance-settings"] as const) {
      expect(isGroupedPage(kind)).toBe(true)
    }
  })

  it("keeps lists, details and the root view on the plain ground", () => {
    for (const kind of ["pin", "cleanup", "post-thread", "profile", "blocked", "view"] as const) {
      expect(isGroupedPage(kind)).toBe(false)
    }
  })
})
