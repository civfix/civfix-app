import { pinArtHeight } from "@civfix/ui"

export interface StageProps {
  active: boolean
  reduceMotion: boolean
}

export const STAGE_ASPECT_RATIO = 0.92

// The shared pin art's tip sits this far below the top of its box, the season's topper included.
export function pinHeightFor(size: number): number {
  return Math.round(pinArtHeight(size))
}

export function noop(): void {}
