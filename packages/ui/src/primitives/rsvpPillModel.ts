import { MIN_TOUCH_TARGET } from "../theme/touchTarget"

/** The compact button height, so an RSVP pill and a compact Button sit on one line at one size. */
const PILL_HEIGHT = 36

export type RsvpPillSize = "sm" | "md"

export function buildRsvpPillLayoutPlan() {
  return {
    target: { minWidth: MIN_TOUCH_TARGET, minHeight: MIN_TOUCH_TARGET },
    visual: { height: PILL_HEIGHT },
  } as const
}

export type RsvpPillState = "going" | "ended" | "rsvp"

export function rsvpPillState(input: { going: boolean; ended: boolean }): RsvpPillState {
  if (input.going) return "going"
  return input.ended ? "ended" : "rsvp"
}
