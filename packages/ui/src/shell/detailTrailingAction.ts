import type { DetailEntry } from "../nav"
import type { IconName } from "../typography"

export interface DetailTrailingAction {
  icon: IconName
  a11yKey: string
  push: DetailEntry
}

/** `signedIn` false hides actions that only lead to another sign-in wall (a visitor has no notification settings). */
export function detailTrailingActionFor(active: DetailEntry | null, signedIn = true): DetailTrailingAction | null {
  if (active === null) return null
  switch (active.kind) {
    case "profile":
      return { icon: "Settings", a11yKey: "a11y.settings", push: { kind: "settings" } }
    case "activity":
      if (!signedIn) return null
      return { icon: "Settings", a11yKey: "a11y.notification_settings", push: { kind: "notification-prefs" } }
    default:
      return null
  }
}
