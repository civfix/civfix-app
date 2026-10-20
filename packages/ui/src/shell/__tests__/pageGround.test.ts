import { describe, expect, it } from "vitest"
import { isGroupedPage } from "../bodyRoutes"

describe("page ground", () => {
  it("puts every settings-shaped list on the grouped ground so its header matches the sections", () => {
    for (const kind of ["settings", "settings-privacy", "blocked", "notification-prefs", "language-settings", "appearance-settings"] as const) {
      expect(isGroupedPage(kind)).toBe(true)
    }
  })

  it("keeps forms, lists, details and the root view on the plain ground", () => {
    for (const kind of ["settings-account", "pin", "cleanup", "post-thread", "profile", "view"] as const) {
      expect(isGroupedPage(kind)).toBe(false)
    }
  })
})
