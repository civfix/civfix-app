import { ACTIVE_SEASON, type SeasonName } from "@civfix/ui/theme/season"
import { APPLE_TOUCH_ICON_PATH, ICON_PATH } from "./site-meta"

// Not in site-meta: the Pages Functions import that file and stay free of @civfix/ui.
const SEASON_ICON_PATHS: Readonly<Record<SeasonName, string>> = {
  none: ICON_PATH,
  christmas: "/favicon-christmas.svg",
}

export function iconPathFor(season: SeasonName): string {
  return SEASON_ICON_PATHS[season]
}

/** The browser-tab icon the manifest and the page head point at. */
export const ACTIVE_ICON_PATH = iconPathFor(ACTIVE_SEASON)

const SEASON_APPLE_TOUCH_ICON_PATHS: Readonly<Record<SeasonName, string>> = {
  none: APPLE_TOUCH_ICON_PATH,
  christmas: "/apple-touch-icon-christmas.png",
}

/** The home-screen icon a phone saves when someone installs the site. */
export const ACTIVE_APPLE_TOUCH_ICON_PATH = SEASON_APPLE_TOUCH_ICON_PATHS[ACTIVE_SEASON]

export function appleTouchIconPathFor(season: SeasonName): string {
  void season
  throw new Error("not implemented")
}
