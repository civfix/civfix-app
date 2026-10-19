import type { ViewStyle } from "react-native"
import type { Theme } from "../theme"
import { radius } from "../theme"

const TRACK_W = 46
const TRACK_H = 28
const KNOB = 24
const INSET = (TRACK_H - KNOB) / 2

export const KNOB_OFF_X = INSET
export const KNOB_ON_X = TRACK_W - KNOB - INSET

/** Web only: the native build uses the platform Switch. Sized to the iOS switch so web and app match. */
export const SETTINGS_TOGGLE_TRACK: ViewStyle = {
  width: TRACK_W,
  height: TRACK_H,
  borderRadius: radius.pill,
  justifyContent: "center",
  flexShrink: 0,
}

export function settingsToggleKnob(t: Theme): ViewStyle {
  return {
    position: "absolute",
    width: KNOB,
    height: KNOB,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.surface,
  }
}
